import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  SharedCalendarService,
  SharedDocumentService,
  SharedOpsError,
} from "./services.ts";

const CLUB = "club-1";

/**
 * In-memory SqlClient covering the statement shapes emitted by
 * SharedDocumentService and SharedCalendarService.
 */
class FakeOpsDb {
  documents: Record<string, unknown>[] = [];
  events: Record<string, unknown>[] = [];
  private seq = 0;

  private nextId(prefix: string) {
    this.seq += 1;
    return `${prefix}-${this.seq}`;
  }

  async query(text: string, params: unknown[] = []) {
    const sql = text.replace(/\s+/g, " ").trim();

    // --- calendar -------------------------------------------------
    if (sql.startsWith("SELECT * FROM shared_calendar_events")) {
      const [clubId, from, to] = params as string[];
      const eventType = sql.includes("event_type =")
        ? params[params.length - 1]
        : null;
      const rows = this.events.filter((e) => {
        if (e.club_id !== clubId || e.status === "cancelled") return false;
        const start = Date.parse(String(e.starts_at));
        if (start >= Date.parse(to)) return false;
        if (e.recurrence_rule == null) {
          const end = e.ends_at ? Date.parse(String(e.ends_at)) : null;
          if (!(end === null || end > Date.parse(from))) return false;
        }
        if (eventType && e.event_type !== eventType) return false;
        return true;
      });
      return { rows: rows.map((r) => ({ ...r })) };
    }

    // --- documents -------------------------------------------------
    if (sql.startsWith("INSERT INTO shared_documents")) {
      const isVersion = sql.includes("parent_document_id");
      const row: Record<string, unknown> = {
        id: this.nextId("doc"),
        club_id: params[0],
        title: params[1],
        category: params[2],
        storage_key: params[3],
        content_type: params[4],
        size_bytes: params[5],
        classification: params[6],
        uploaded_by_user_id: params[7],
        metadata: params[8],
        version: isVersion ? params[9] : 1,
        parent_document_id: isVersion ? params[10] : null,
        root_document_id: isVersion ? params[11] : null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      this.documents.push(row);
      return { rows: [{ ...row }] };
    }

    if (sql.startsWith("SELECT * FROM shared_documents WHERE club_id = $1 AND id = $2")) {
      const row = this.documents.find(
        (d) => d.club_id === params[0] && d.id === params[1],
      );
      return { rows: row ? [{ ...row }] : [] };
    }

    if (
      sql.includes("COALESCE(root_document_id, id) = $2") &&
      sql.includes("ORDER BY version DESC")
    ) {
      const rows = this.familyRows(String(params[0]), String(params[1]));
      rows.sort((a, b) => Number(b.version) - Number(a.version));
      return { rows: rows.slice(0, 1).map((r) => ({ ...r })) };
    }

    if (
      sql.includes("COALESCE(root_document_id, id) = $2") &&
      sql.includes("ORDER BY version ASC")
    ) {
      const rows = this.familyRows(String(params[0]), String(params[1]));
      rows.sort((a, b) => Number(a.version) - Number(b.version));
      return { rows: rows.map((r) => ({ ...r })) };
    }

    if (sql.startsWith("SELECT d.* FROM shared_documents d")) {
      const clubId = String(params[0]);
      const parents = new Set(
        this.documents
          .filter((d) => d.club_id === clubId && d.parent_document_id != null)
          .map((d) => String(d.parent_document_id)),
      );
      const rows = this.documents.filter(
        (d) => d.club_id === clubId && !parents.has(String(d.id)),
      );
      return { rows: rows.map((r) => ({ ...r })) };
    }

    if (sql.startsWith("UPDATE shared_documents") && sql.includes("title = COALESCE")) {
      const row = this.documents.find(
        (d) => d.club_id === params[0] && d.id === params[1],
      );
      if (!row) return { rows: [] };
      if (params[2] != null) row.title = params[2];
      if (params[3]) row.category = params[4];
      if (params[5] != null) row.classification = params[5];
      return { rows: [{ ...row }] };
    }

    throw new Error(`FakeOpsDb: unhandled query: ${sql}`);
  }

  private familyRows(clubId: string, root: string) {
    return this.documents.filter(
      (d) =>
        d.club_id === clubId &&
        String(d.root_document_id ?? d.id) === root,
    );
  }
}

class FakeStorage {
  objects = new Map<string, Buffer>();
  async putObject(input: { key: string; body: Buffer }) {
    this.objects.set(input.key, input.body);
  }
  async createDownloadUrl(input: { key: string }) {
    return `https://files.test/${input.key}`;
  }
}

describe("SharedDocumentService uploads and versioning", () => {
  it("stores bytes via the storage port and registers the document", async () => {
    const db = new FakeOpsDb();
    const storage = new FakeStorage();
    const svc = new SharedDocumentService(db as never, storage as never);

    const doc = await svc.upload(CLUB, {
      title: "Match report",
      fileName: "report.pdf",
      contentType: "application/pdf",
      classification: "confidential",
      body: Buffer.from("pdf-bytes"),
    });

    assert.equal(doc.version, 1);
    assert.equal(doc.classification, "confidential");
    assert.equal(storage.objects.size, 1);
    const key = [...storage.objects.keys()][0]!;
    assert.ok(key.includes(`clubs/${CLUB}/documents/`));
  });

  it("rejects uploads when no storage write path is configured", async () => {
    const db = new FakeOpsDb();
    const svc = new SharedDocumentService(db as never);
    await assert.rejects(
      svc.upload(CLUB, {
        title: "x",
        fileName: "x.txt",
        body: Buffer.from("x"),
      }),
      (err: unknown) => err instanceof SharedOpsError && err.status === 503,
    );
  });

  it("creates linked versions and resolves the family head", async () => {
    const db = new FakeOpsDb();
    const storage = new FakeStorage();
    const svc = new SharedDocumentService(db as never, storage as never);

    const v1 = await svc.upload(CLUB, {
      title: "Policy",
      fileName: "policy.txt",
      body: Buffer.from("v1"),
    });
    const v2 = await svc.uploadVersion(CLUB, v1.id, {
      fileName: "policy.txt",
      body: Buffer.from("v2"),
    });
    assert.ok(v2);
    assert.equal(v2.version, 2);
    assert.equal(v2.parentDocumentId, v1.id);
    assert.equal(v2.rootDocumentId, v1.id);

    // Uploading against the OLD version still lands on the head.
    const v3 = await svc.uploadVersion(CLUB, v1.id, {
      fileName: "policy.txt",
      body: Buffer.from("v3"),
    });
    assert.ok(v3);
    assert.equal(v3.version, 3);
    assert.equal(v3.parentDocumentId, v2!.id);

    const history = await svc.listVersions(CLUB, v1.id);
    assert.deepEqual(history.map((v) => v.version), [1, 2, 3]);

    // Register lists only the head version.
    const register = await svc.list(CLUB);
    assert.equal(register.length, 1);
    assert.equal(register[0]!.id, v3!.id);
  });

  it("updates classification controls on the family head", async () => {
    const db = new FakeOpsDb();
    const storage = new FakeStorage();
    const svc = new SharedDocumentService(db as never, storage as never);
    const doc = await svc.upload(CLUB, {
      title: "Contract",
      fileName: "c.pdf",
      classification: "internal",
      body: Buffer.from("x"),
    });
    const updated = await svc.update(CLUB, doc.id, {
      classification: "restricted",
      category: "contracts",
    });
    assert.ok(updated);
    assert.equal(updated.classification, "restricted");
    assert.equal(updated.category, "contracts");

    await assert.rejects(
      svc.update(CLUB, doc.id, { classification: "top-secret" }),
      (err: unknown) => err instanceof SharedOpsError,
    );
  });
});

describe("SharedCalendarService recurrence", () => {
  function seedWeeklySeries(db: FakeOpsDb) {
    db.events.push({
      id: "series-1",
      club_id: CLUB,
      title: "Training",
      event_type: "training",
      starts_at: "2026-01-05T09:00:00.000Z", // a Monday
      ends_at: "2026-01-05T10:00:00.000Z",
      all_day: false,
      location: "Pitch 1",
      recurrence_rule: "FREQ=WEEKLY",
      source_module: null,
      source_ref: null,
      status: "confirmed",
    });
  }

  it("expands a weekly series into occurrences inside the window", async () => {
    const db = new FakeOpsDb();
    seedWeeklySeries(db);
    const svc = new SharedCalendarService(db as never);

    const events = await svc.listBetween(
      CLUB,
      "2026-01-01T00:00:00.000Z",
      "2026-01-31T00:00:00.000Z",
    );

    // Mondays in January 2026 after the 5th: 5,12,19,26 -> 4 occurrences.
    assert.equal(events.length, 4);
    assert.ok(events.every((e) => e.recurring === true));
    assert.ok(events.every((e) => e.id === "series-1"));
    assert.equal(events[0]!.startsAt, "2026-01-05T09:00:00.000Z");
    assert.equal(events[3]!.startsAt, "2026-01-26T09:00:00.000Z");
    // Duration is preserved on each occurrence.
    assert.equal(events[0]!.endsAt, "2026-01-05T10:00:00.000Z");
  });

  it("filters occurrences by event type", async () => {
    const db = new FakeOpsDb();
    seedWeeklySeries(db);
    const svc = new SharedCalendarService(db as never);

    const none = await svc.listBetween(
      CLUB,
      "2026-01-01T00:00:00.000Z",
      "2026-01-31T00:00:00.000Z",
      { eventType: "fixture" },
    );
    assert.equal(none.length, 0);

    const matches = await svc.listBetween(
      CLUB,
      "2026-01-01T00:00:00.000Z",
      "2026-01-31T00:00:00.000Z",
      { eventType: "training" },
    );
    assert.equal(matches.length, 4);
  });
});
