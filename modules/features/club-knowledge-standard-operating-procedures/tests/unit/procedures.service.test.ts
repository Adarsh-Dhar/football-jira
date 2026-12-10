import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ProceduresService } from "../../services/procedures.service.ts";
import { SOP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedProcedures(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "procedures-1",
    club_id: CLUB,
    title: null,
    category: null,
    owner_id: null,
    content_ref: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("sop_procedures", [row]);
  return row;
}

describe("ProceduresService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ProceduresService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
      category: "test-category",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "sop.procedures.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedProcedures(db);
    const service = new ProceduresService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ProceduresService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a active event", async () => {
    const db = new FakeSqlClient();
    seedProcedures(db, { status: "draft" });
    const service = new ProceduresService(db);

    const record = await service.approve(CLUB, "user-1", "procedures-1");

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "sop.procedures.active"),
    );
  });

  it("Reject emits a active event", async () => {
    const db = new FakeSqlClient();
    seedProcedures(db, { status: "draft" });
    const service = new ProceduresService(db);

    const record = await service.reject(CLUB, "user-1", "procedures-1");

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "sop.procedures.active"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedProcedures(db, { status: "retired" });
    const service = new ProceduresService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "procedures-1", {
          status: "retired",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SOP_ERROR_CODES.PROCEDURES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedProcedures(db, { status: "draft" });
    const service = new ProceduresService(db);

    const record = await service.update(CLUB, "user-1", "procedures-1", {
      status: "active",
    });

    assert.equal(record.status, "active");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "sop.procedures.active"),
    );
  });
});
