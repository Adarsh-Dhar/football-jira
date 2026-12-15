import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createDomainEvent } from "./envelope.ts";
import {
  SharedConsumerRegistry,
  dispatchDomainEvent,
} from "./consumer.ts";
import { SharedEventRelay } from "./relay.ts";
import { createSharedEventRuntime } from "./runtime.ts";
import { OUTBOX_SOURCES, type OutboxSource } from "./outbox-sources.ts";
import { EVENT_CATALOG } from "./event-catalog.ts";
import type { RetryPolicy } from "./outbox.ts";

const CLUB = "11111111-1111-1111-1111-111111111111";
const SOURCE: OutboxSource = {
  module: "test-module",
  table: "squad_event_outbox",
  eventColumn: "event_type",
};

const FAST_POLICY: RetryPolicy = {
  maxAttempts: 3,
  baseDelayMs: 0,
  maxDelayMs: 0,
  multiplier: 1,
};

interface FakeOutboxRow {
  id: string;
  club_id: string;
  event_name: string;
  payload: unknown;
  created_at: number;
}

interface FakeAttempt {
  attempts: number;
  next_attempt_at: number;
  claimed_until: number | null;
  claimed_by?: string | null;
}

/**
 * In-memory SqlClient emulating the relay's query patterns:
 * outbox scans, attempt claims/backoff, terminal logs,
 * processed_events claims and dead letters.
 */
class FakeRelayDb {
  outbox = new Map<string, FakeOutboxRow[]>();
  attempts = new Map<string, FakeAttempt & { club_id: string }>();
  log = new Map<string, { outcome: string }>();
  processed = new Set<string>();
  deadLetters: Array<Record<string, unknown>> = [];
  auditEvents: Array<Record<string, unknown>> = [];
  private seq = 0;

  addOutboxRow(
    table: string,
    event: unknown,
    clubId = CLUB,
  ): string {
    const id = `row-${++this.seq}`;
    const rows = this.outbox.get(table) ?? [];
    const payload = event as { eventName?: string };
    rows.push({
      id,
      club_id: clubId,
      event_name: payload.eventName ?? "",
      payload: event,
      created_at: this.seq,
    });
    this.outbox.set(table, rows);
    return id;
  }

  key(table: string, rowId: string) {
    return `${table}:${rowId}`;
  }

  async query<TRow = Record<string, unknown>>(
    text: string,
    params: unknown[] = [],
  ): Promise<{ rows: TRow[] }> {
    // Outbox scan
    if (text.includes("FROM squad_event_outbox t")) {
      const [clubId, table, limit] = params as [string, string, number];
      const now = Date.now();
      const rows = (this.outbox.get(table) ?? [])
        .filter((r) => r.club_id === clubId)
        .filter((r) => !this.log.has(this.key(table, r.id)))
        .filter((r) => {
          const a = this.attempts.get(this.key(table, r.id));
          if (!a) return true;
          const backedOff = a.next_attempt_at > now;
          const claimed = a.claimed_until !== null && a.claimed_until > now;
          return !backedOff && !claimed;
        })
        .sort((a, b) => a.created_at - b.created_at || a.id.localeCompare(b.id))
        .slice(0, limit)
        .map((r) => ({
          id: r.id,
          club_id: r.club_id,
          event_name: r.event_name,
          payload: r.payload,
        }));
      return { rows: rows as TRow[] };
    }

    // Attempt claim (INSERT ... ON CONFLICT ... RETURNING attempts)
    if (text.includes("INSERT INTO shared_event_relay_attempts")) {
      const [table, rowId, clubId, leaseMs, workerId] = params as [
        string,
        string,
        string,
        number,
        string,
      ];
      const key = this.key(table, rowId);
      const now = Date.now();
      const existing = this.attempts.get(key);
      const claimable =
        !existing ||
        (existing.next_attempt_at <= now &&
          (existing.claimed_until === null ||
            existing.claimed_until < now));
      if (!claimable) return { rows: [] };
      if (existing) {
        existing.claimed_until = now + leaseMs;
        existing.claimed_by = workerId;
        return { rows: [{ attempts: existing.attempts }] as TRow[] };
      }
      this.attempts.set(key, {
        club_id: clubId,
        attempts: 0,
        next_attempt_at: now,
        claimed_until: now + leaseMs,
        claimed_by: workerId,
      });
      return { rows: [{ attempts: 0 }] as TRow[] };
    }

    // Failure backoff (conditional on claim ownership)
    if (text.includes("UPDATE shared_event_relay_attempts")) {
      const [table, rowId, delay, lastError, workerId] = params as [
        string,
        string,
        number,
        string,
        string,
      ];
      const a = this.attempts.get(this.key(table, rowId));
      if (a && (a.claimed_by === workerId || a.claimed_by == null)) {
        a.attempts += 1;
        a.next_attempt_at = Date.now() + delay;
        a.claimed_until = null;
        a.claimed_by = null;
        return { rows: [{ row_id: rowId }] as TRow[] };
      }
      return { rows: [] };
    }

    // Terminal log
    if (text.includes("INSERT INTO shared_event_relay_log")) {
      const [table, rowId, , , , outcome] = params as unknown[];
      this.log.set(this.key(table as string, rowId as string), {
        outcome: outcome as string,
      });
      return { rows: [] };
    }

    // Attempt cleanup (conditional on claim ownership)
    if (text.includes("DELETE FROM shared_event_relay_attempts")) {
      const [table, rowId, workerId] = params as [string, string, string];
      const a = this.attempts.get(this.key(table, rowId));
      if (a && (a.claimed_by === workerId || a.claimed_by == null)) {
        this.attempts.delete(this.key(table, rowId));
      }
      return { rows: [] };
    }

    // processed_events claim / release
    if (text.includes("INSERT INTO processed_events")) {
      const [consumer, eventId] = params as [string, string];
      const key = `${consumer}:${eventId}`;
      if (this.processed.has(key)) return { rows: [] };
      this.processed.add(key);
      return { rows: [{ event_id: eventId }] as TRow[] };
    }
    if (text.includes("DELETE FROM processed_events")) {
      const [consumer, eventId] = params as [string, string];
      this.processed.delete(`${consumer}:${eventId}`);
      return { rows: [] };
    }

    // Dead letters (transport + per-consumer)
    if (text.includes("INSERT INTO shared_event_dead_letters")) {
      this.deadLetters.push({
        consumer: params[1],
        event_id: params[2],
        event_name: params[3],
        last_error: params[params.length - 1],
      });
      return { rows: [] };
    }

    // Shared audit consumer
    if (text.includes("INSERT INTO shared_audit_events")) {
      this.auditEvents.push({
        club_id: params[0],
        action: params[2],
        resource_type: params[3],
        resource_id: params[4],
        metadata: params[5],
        correlation_id: params[6],
      });
      return { rows: [] };
    }

    throw new Error(`FakeRelayDb: unhandled query: ${text}`);
  }
}

function makeEvent(name = "squad.player.updated", payload: unknown = { playerId: "p1" }) {
  return createDomainEvent(name, payload, {
    clubId: CLUB,
    aggregateType: "player",
    aggregateId: "p1",
    actorId: "user-1",
  });
}

function makeRelay(
  db: FakeRelayDb,
  registry?: SharedConsumerRegistry,
  workerId?: string,
) {
  return new SharedEventRelay(db as never, registry ?? new SharedConsumerRegistry(), {
    sources: [SOURCE],
    policy: FAST_POLICY,
    workerId,
  });
}

describe("SharedEventRelay", () => {
  it("delivers a matching event once and logs it terminal", async () => {
    const db = new FakeRelayDb();
    const registry = new SharedConsumerRegistry();
    let calls = 0;
    registry.register({
      id: "test-consumer",
      pattern: "squad.",
      handler: async () => {
        calls += 1;
      },
    });
    const event = makeEvent();
    db.addOutboxRow(SOURCE.table, event);

    const relay = makeRelay(db, registry);
    const stats = await relay.runOnce(CLUB);

    assert.equal(stats.scanned, 1);
    assert.equal(stats.delivered, 1);
    assert.equal(calls, 1);
    assert.equal(db.log.get(`${SOURCE.table}:row-1`)?.outcome, "delivered");
    assert.equal(db.attempts.size, 0);

    // Second tick: nothing left to scan.
    const again = await relay.runOnce(CLUB);
    assert.equal(again.scanned, 0);
    assert.equal(calls, 1);
  });

  it("logs no_consumers when nothing matches", async () => {
    const db = new FakeRelayDb();
    const relay = makeRelay(db);
    db.addOutboxRow(SOURCE.table, makeEvent("injury.reported"));

    const stats = await relay.runOnce(CLUB);
    assert.equal(stats.delivered, 0);
    assert.equal(
      db.log.get(`${SOURCE.table}:row-1`)?.outcome,
      "no_consumers",
    );
  });

  it("retries a failing consumer until it succeeds", async () => {
    const db = new FakeRelayDb();
    const registry = new SharedConsumerRegistry();
    let calls = 0;
    registry.register({
      id: "flaky",
      pattern: "squad.",
      handler: async () => {
        calls += 1;
        if (calls < 3) throw new Error("boom");
      },
    });
    db.addOutboxRow(SOURCE.table, makeEvent());
    const relay = makeRelay(db, registry);

    await relay.runOnce(CLUB);
    assert.equal(calls, 1);
    assert.equal(db.attempts.get(`${SOURCE.table}:row-1`)?.attempts, 1);
    assert.equal(db.log.size, 0);

    await relay.runOnce(CLUB);
    assert.equal(calls, 2);

    const stats = await relay.runOnce(CLUB);
    assert.equal(calls, 3);
    assert.equal(stats.delivered, 1);
    assert.equal(db.log.get(`${SOURCE.table}:row-1`)?.outcome, "delivered");
  });

  it("dead-letters a consumer that exhausts the retry policy", async () => {
    const db = new FakeRelayDb();
    const registry = new SharedConsumerRegistry();
    registry.register({
      id: "always-fails",
      pattern: "squad.",
      handler: async () => {
        throw new Error("permanent");
      },
    });
    db.addOutboxRow(SOURCE.table, makeEvent());
    const relay = makeRelay(db, registry);

    for (let i = 0; i < 3; i += 1) await relay.runOnce(CLUB);

    assert.equal(db.deadLetters.length, 1);
    assert.equal(db.deadLetters[0]?.consumer, "always-fails");
    assert.equal(
      db.log.get(`${SOURCE.table}:row-1`)?.outcome,
      "dead_lettered",
    );
    assert.equal(db.attempts.size, 0);

    const stats = await relay.runOnce(CLUB);
    assert.equal(stats.scanned, 0);
  });

  it("dead-letters malformed payloads immediately", async () => {
    const db = new FakeRelayDb();
    const relay = makeRelay(db);
    db.addOutboxRow(SOURCE.table, { not: "an envelope" });

    const stats = await relay.runOnce(CLUB);
    assert.equal(stats.malformed, 1);
    assert.equal(db.deadLetters[0]?.consumer, "shared-relay:transport");
    assert.equal(
      db.log.get(`${SOURCE.table}:row-1`)?.outcome,
      "malformed",
    );
  });

  it("keeps per-consumer idempotency when one of two consumers fails", async () => {
    const db = new FakeRelayDb();
    const registry = new SharedConsumerRegistry();
    let good = 0;
    let bad = 0;
    registry.register({
      id: "good",
      pattern: "squad.",
      handler: async () => {
        good += 1;
      },
    });
    registry.register({
      id: "bad",
      pattern: "squad.",
      handler: async () => {
        bad += 1;
        if (bad === 1) throw new Error("first attempt fails");
      },
    });
    db.addOutboxRow(SOURCE.table, makeEvent());
    const relay = makeRelay(db, registry);

    await relay.runOnce(CLUB);
    assert.equal(good, 1);
    assert.equal(bad, 1);
    assert.equal(db.log.size, 0);

    const stats = await relay.runOnce(CLUB);
    // 'good' was already claimed in processed_events -> skipped.
    assert.equal(good, 1);
    assert.equal(bad, 2);
    assert.equal(stats.delivered, 1);
    assert.equal(stats.skipped, 1);
    assert.equal(
      db.log.get(`${SOURCE.table}:row-1`)?.outcome,
      "delivered",
    );
  });

  it("does not rescan rows whose claim lease is still held", async () => {
    const db = new FakeRelayDb();
    const relay = makeRelay(db);
    db.addOutboxRow(SOURCE.table, makeEvent());
    db.attempts.set(`${SOURCE.table}:row-1`, {
      club_id: CLUB,
      attempts: 0,
      next_attempt_at: Date.now() - 1000, // due
      claimed_until: Date.now() + 60_000, // but claimed
    });

    const stats = await relay.runOnce(CLUB);
    assert.equal(stats.scanned, 0);
  });

  it("ignores rows belonging to other clubs", async () => {
    const db = new FakeRelayDb();
    const relay = makeRelay(db);
    db.addOutboxRow(
      SOURCE.table,
      makeEvent(),
      "22222222-2222-2222-2222-222222222222",
    );
    const stats = await relay.runOnce(CLUB);
    assert.equal(stats.scanned, 0);
  });

  it("lets a second worker reclaim a row after the first worker's lease expires", async () => {
    const db = new FakeRelayDb();
    const registry = new SharedConsumerRegistry();
    let calls = 0;
    registry.register({
      id: "c",
      pattern: "squad.",
      handler: async () => {
        calls += 1;
      },
    });
    db.addOutboxRow(SOURCE.table, makeEvent());
    // A crashed worker's expired claim: due, lease lapsed, owned
    // by a worker that will never come back.
    db.attempts.set(`${SOURCE.table}:row-1`, {
      club_id: CLUB,
      attempts: 1,
      next_attempt_at: Date.now() - 1000,
      claimed_until: Date.now() - 1000,
      claimed_by: "dead-worker",
    });

    const relay = makeRelay(db, registry, "worker-b");
    const stats = await relay.runOnce(CLUB);

    assert.equal(stats.delivered, 1);
    assert.equal(calls, 1);
    assert.equal(
      db.log.get(`${SOURCE.table}:row-1`)?.outcome,
      "delivered",
    );
  });

  it("does not double-deliver when two workers race the same row", async () => {
    const db = new FakeRelayDb();
    const registryA = new SharedConsumerRegistry();
    const registryB = new SharedConsumerRegistry();
    let calls = 0;
    const handler = async () => {
      calls += 1;
    };
    registryA.register({ id: "a", pattern: "squad.", handler });
    registryB.register({ id: "b", pattern: "squad.", handler });
    db.addOutboxRow(SOURCE.table, makeEvent());

    const workerA = makeRelay(db, registryA, "worker-a");
    const workerB = makeRelay(db, registryB, "worker-b");

    // Worker A claims and delivers first.
    await workerA.runOnce(CLUB);
    assert.equal(calls, 1);

    // Worker B's tick finds the row already logged - no rescan,
    // no second delivery even though it shares the same db.
    const statsB = await workerB.runOnce(CLUB);
    assert.equal(statsB.scanned, 0);
    assert.equal(calls, 1);
  });

  it("a stale worker cannot delete a claim that was retaken mid-dispatch", async () => {
    const db = new FakeRelayDb();
    const registry = new SharedConsumerRegistry();
    registry.register({
      id: "c",
      pattern: "squad.",
      handler: async () => {
        // Simulate the lease expiring mid-dispatch and worker-b
        // retaking the row before worker-a completes.
        const a = db.attempts.get(`${SOURCE.table}:row-1`);
        if (a) {
          a.claimed_by = "worker-b";
          a.claimed_until = Date.now() + 60_000;
        }
      },
    });
    db.addOutboxRow(SOURCE.table, makeEvent());

    const relay = makeRelay(db, registry, "worker-a");
    await relay.runOnce(CLUB);

    // Terminal log was still written (delivery really happened),
    // but the attempt row belongs to worker-b now and must survive.
    const attempt = db.attempts.get(`${SOURCE.table}:row-1`);
    assert.ok(attempt, "attempt row should not be deleted by stale worker");
    assert.equal(attempt.claimed_by, "worker-b");
  });

  it("a stale worker cannot schedule a retry on a retaken claim", async () => {
    const db = new FakeRelayDb();
    const registry = new SharedConsumerRegistry();
    registry.register({
      id: "flaky",
      pattern: "squad.",
      handler: async () => {
        const a = db.attempts.get(`${SOURCE.table}:row-1`);
        if (a) {
          a.claimed_by = "worker-b";
          a.claimed_until = Date.now() + 60_000;
        }
        throw new Error("boom");
      },
    });
    db.addOutboxRow(SOURCE.table, makeEvent());

    const relay = makeRelay(db, registry, "worker-a");
    await relay.runOnce(CLUB);

    const attempt = db.attempts.get(`${SOURCE.table}:row-1`);
    assert.ok(attempt);
    assert.equal(attempt.claimed_by, "worker-b");
    assert.equal(attempt.attempts, 0, "stale worker must not bump attempts");
  });

  it("accumulates metrics across ticks", async () => {
    const db = new FakeRelayDb();
    const registry = new SharedConsumerRegistry();
    registry.register({
      id: "c",
      pattern: "squad.",
      handler: async () => {},
    });
    db.addOutboxRow(SOURCE.table, makeEvent());
    const relay = makeRelay(db, registry);
    await relay.runOnce(CLUB);
    await relay.runOnce(CLUB);
    const m = relay.getMetrics();
    assert.equal(m.ticks, 2);
    assert.equal(m.scanned, 1);
    assert.equal(m.delivered, 1);
    assert.equal(m.perSource[SOURCE.table]?.delivered, 1);
  });
});

describe("shared event runtime", () => {
  it("writes a shared audit event for every catalog prefix", async () => {
    const db = new FakeRelayDb();
    const { registry } = createSharedEventRuntime(db as never);
    const event = makeEvent("squad.player.created");
    const outcome = await dispatchDomainEvent(registry, event, {
      db: db as never,
    });
    assert.equal(outcome.delivered, 1);
    assert.equal(db.auditEvents.length, 1);
    assert.equal(db.auditEvents[0]?.action, "event:squad.player.created");
    assert.equal(db.auditEvents[0]?.club_id, CLUB);
  });

  it("covers every catalog module with an outbox source", () => {
    const modules = new Set(OUTBOX_SOURCES.map((s) => s.module));
    for (const name of Object.keys(EVENT_CATALOG)) {
      assert.ok(modules.has(name), `missing outbox source for ${name}`);
    }
    assert.equal(OUTBOX_SOURCES.length, Object.keys(EVENT_CATALOG).length);
  });
});
