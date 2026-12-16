import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  NotificationDeliveryService,
  type DeliveryProvider,
} from "./delivery.ts";
import type { SqlClient } from "../eligibility/sql-client.ts";

/**
 * Minimal in-memory SqlClient covering the statements emitted by
 * NotificationDeliveryService: contacts upsert/select, the
 * enqueue INSERT...SELECT (modeled as returning seeded notification
 * ids), the due-deliveries join select and the status updates.
 */
const CLUB = "club-1";
const USER = "11111111-1111-4111-8111-111111111111";

class FakeDeliveryDb {
  contacts: Record<string, unknown>[] = [];
  notifications: Record<string, unknown>[] = [];
  deliveries: Record<string, unknown>[] = [];
  private seq = 0;

  seedNotification(row: Record<string, unknown>) {
    this.notifications.push({
      id: `notif-${++this.seq}`,
      club_id: CLUB,
      recipient_user_id: USER,
      type: "task.assigned",
      title: "Task assigned",
      body: "You have a new task",
      link: null,
      channel: "email",
      delivered_at: null,
      created_at: new Date().toISOString(),
      ...row,
    });
  }

  async query(text: string, params: unknown[] = []) {
    const sql = text.replace(/\s+/g, " ").trim();

    if (sql.startsWith("INSERT INTO shared_notification_contacts")) {
      const [clubId, userId, channel, address] = params as string[];
      const existing = this.contacts.find(
        (c) =>
          c.club_id === clubId &&
          c.user_id === userId &&
          c.channel === channel,
      );
      if (existing) {
        existing.address = address;
        return {
          rows: [{ channel: existing.channel, address: existing.address }],
        };
      }
      const row = { club_id: clubId, user_id: userId, channel, address };
      this.contacts.push(row);
      return { rows: [{ channel, address }] };
    }

    if (sql.startsWith("SELECT channel, address FROM shared_notification_contacts")) {
      return {
        rows: this.contacts
          .filter((c) => c.club_id === params[0] && c.user_id === params[1])
          .map((c) => ({ channel: c.channel, address: c.address })),
      };
    }

    if (sql.startsWith("INSERT INTO shared_notification_deliveries")) {
      // Emulate the INSERT...SELECT: one delivery per eligible
      // notification without an existing delivery row.
      const inserted: Record<string, unknown>[] = [];
      for (const n of this.notifications) {
        if (n.club_id !== params[0]) continue;
        if (!["email", "push"].includes(String(n.channel))) continue;
        if (n.delivered_at != null) continue;
        const dup = this.deliveries.some(
          (d) =>
            d.notification_id === n.id && d.channel === n.channel,
        );
        if (dup) continue;
        const contact = this.contacts.find(
          (c) =>
            c.club_id === n.club_id &&
            c.user_id === n.recipient_user_id &&
            c.channel === n.channel,
        );
        const row = {
          id: `del-${++this.seq}`,
          club_id: n.club_id,
          notification_id: n.id,
          channel: n.channel,
          destination: contact?.address ?? null,
          status: contact?.address ? "pending" : "skipped",
          attempts: 0,
          max_attempts: 5,
          next_retry_at: new Date().toISOString(),
          last_error: contact?.address
            ? null
            : `No ${n.channel} contact registered for recipient`,
          created_at: new Date().toISOString(),
        };
        this.deliveries.push(row);
        inserted.push({ id: row.id });
      }
      return { rows: inserted };
    }

    if (sql.startsWith("SELECT d.*, n.title, n.body, n.link")) {
      const clubId = params[0];
      const limit = Number(params[1]);
      const rows = this.deliveries
        .filter(
          (d) =>
            d.club_id === clubId &&
            ["pending", "failed"].includes(String(d.status)) &&
            Number(d.attempts) < Number(d.max_attempts) &&
            String(d.next_retry_at) <= new Date().toISOString(),
        )
        .slice(0, limit)
        .map((d) => {
          const n = this.notifications.find(
            (x) => x.id === d.notification_id,
          );
          return {
            ...d,
            title: n?.title,
            body: n?.body ?? null,
            link: n?.link ?? null,
          };
        });
      return { rows };
    }

    if (sql.startsWith("UPDATE shared_notification_deliveries") && sql.includes("status = 'skipped'")) {
      const row = this.deliveries.find((d) => d.id === params[0]);
      if (row) {
        row.status = "skipped";
        row.last_error = "No destination address";
      }
      return { rows: [] };
    }

    if (sql.startsWith("UPDATE shared_notification_deliveries") && sql.includes("interval '1 hour'")) {
      const row = this.deliveries.find((d) => d.id === params[0]);
      if (row) {
        row.last_error = `No provider configured for ${params[1]}`;
        row.next_retry_at = new Date(Date.now() + 3600_000).toISOString();
      }
      return { rows: [] };
    }

    if (sql.startsWith("UPDATE shared_notification_deliveries") && sql.includes("status = 'sent'")) {
      const row = this.deliveries.find((d) => d.id === params[0]);
      if (row) {
        row.status = "sent";
        row.attempts = Number(row.attempts) + 1;
        row.provider_ref = params[1] ?? null;
        row.last_error = null;
        row.sent_at = new Date().toISOString();
      }
      return { rows: [] };
    }

    if (sql.startsWith("UPDATE shared_notification_deliveries")) {
      const row = this.deliveries.find((d) => d.id === params[0]);
      if (row) {
        row.status = params[1];
        row.attempts = Number(params[2]);
        row.last_error = params[3];
        row.next_retry_at = params[4];
      }
      return { rows: [] };
    }

    if (sql.startsWith("UPDATE shared_notifications SET delivered_at")) {
      const n = this.notifications.find((x) => x.id === params[0]);
      if (n && n.delivered_at == null) n.delivered_at = new Date().toISOString();
      return { rows: [] };
    }

    if (sql.startsWith("SELECT d.* FROM shared_notification_deliveries")) {
      return {
        rows: this.deliveries
          .filter((d) => d.club_id === params[0])
          .map((d) => ({ ...d })),
      };
    }

    throw new Error(`FakeDeliveryDb: unhandled query: ${sql}`);
  }
}

function svc(db: FakeDeliveryDb) {
  return new NotificationDeliveryService(db as unknown as SqlClient);
}

describe("NotificationDeliveryService contacts", () => {
  it("rejects unknown channels and blank addresses", async () => {
    const db = new FakeDeliveryDb();
    const s = svc(db);
    await assert.rejects(
      s.setContact(CLUB, USER, { channel: "sms", address: "x" }),
      /email.*push/,
    );
    await assert.rejects(
      s.setContact(CLUB, USER, { channel: "email", address: "  " }),
      /required/,
    );
  });

  it("upserts a contact per channel", async () => {
    const db = new FakeDeliveryDb();
    const s = svc(db);
    await s.setContact(CLUB, USER, { channel: "email", address: "a@b.c" });
    await s.setContact(CLUB, USER, { channel: "email", address: "d@e.f" });
    const contacts = await s.listContacts(CLUB, USER);
    assert.equal(contacts.length, 1);
    assert.equal(contacts[0]!.address, "d@e.f");
  });
});

describe("NotificationDeliveryService queue", () => {
  it("enqueues a delivery for each external notification", async () => {
    const db = new FakeDeliveryDb();
    db.seedNotification({ channel: "email" });
    db.seedNotification({ channel: "push" });
    db.seedNotification({ channel: "in_app" });
    const s = svc(db);
    const enqueued = await s.enqueuePending(CLUB);
    assert.equal(enqueued, 2);
    // Second pass is idempotent.
    assert.equal(await s.enqueuePending(CLUB), 0);
  });

  it("marks deliveries skipped when no contact is registered", async () => {
    const db = new FakeDeliveryDb();
    db.seedNotification({ channel: "email" });
    const s = svc(db);
    await s.enqueuePending(CLUB);
    assert.equal(db.deliveries[0]!.status, "skipped");
    assert.match(String(db.deliveries[0]!.last_error), /No email contact/);
  });

  it("defers deliveries when no provider is configured", async () => {
    const db = new FakeDeliveryDb();
    await svc(db).setContact(CLUB, USER, {
      channel: "email",
      address: "a@b.c",
    });
    db.seedNotification({ channel: "email" });
    const s = svc(db);
    await s.enqueuePending(CLUB);

    // No EMAIL_WEBHOOK_URL in the test env -> deferred, not failed.
    const counts = await s.processPending(CLUB);
    assert.equal(counts.sent, 0);
    assert.equal(counts.skipped, 1);
    assert.equal(db.deliveries[0]!.status, "pending");
    assert.match(String(db.deliveries[0]!.last_error), /No provider/);
  });

  it("sends via an injected provider and marks the notification delivered", async () => {
    const db = new FakeDeliveryDb();
    await svc(db).setContact(CLUB, USER, {
      channel: "email",
      address: "a@b.c",
    });
    db.seedNotification({ channel: "email" });
    const s = svc(db);
    await s.enqueuePending(CLUB);

    const sent: unknown[] = [];
    const provider: DeliveryProvider = {
      channel: "email",
      async send(input) {
        sent.push(input);
        return "provider-ref-1";
      },
    };
    const counts = await s.processPending(CLUB, {
      providers: { email: provider },
    });
    assert.equal(counts.sent, 1);
    assert.equal(db.deliveries[0]!.status, "sent");
    assert.equal(db.deliveries[0]!.provider_ref, "provider-ref-1");
    assert.ok(db.notifications[0]!.delivered_at);
    assert.equal((sent[0] as { to: string }).to, "a@b.c");
  });

  it("retries failures with backoff then dead-letters", async () => {
    const db = new FakeDeliveryDb();
    await svc(db).setContact(CLUB, USER, {
      channel: "push",
      address: "device-token",
    });
    db.seedNotification({ channel: "push" });
    const s = svc(db);
    await s.enqueuePending(CLUB);

    const failing: DeliveryProvider = {
      channel: "push",
      async send() {
        throw new Error("push gateway 500");
      },
    };
    const providers = { push: failing };

    // attempts 1..4 -> failed with future retry; force next_retry_at
    // into the past each round to simulate elapsed backoff.
    for (let i = 1; i <= 4; i += 1) {
      db.deliveries[0]!.next_retry_at = new Date(0).toISOString();
      const counts = await s.processPending(CLUB, { providers });
      assert.equal(counts.failed, 1);
      assert.equal(db.deliveries[0]!.status, "failed");
      assert.equal(db.deliveries[0]!.attempts, i);
    }
    db.deliveries[0]!.next_retry_at = new Date(0).toISOString();
    const last = await s.processPending(CLUB, { providers });
    assert.equal(last.dead, 1);
    assert.equal(db.deliveries[0]!.status, "dead");
    assert.equal(db.deliveries[0]!.attempts, 5);
  });
});
