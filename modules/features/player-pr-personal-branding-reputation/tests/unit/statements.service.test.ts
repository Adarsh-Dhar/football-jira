import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { StatementsService } from "../../services/statements.service.ts";
import { PPR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedStatements(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "statements-1",
    club_id: CLUB,
    incident_id: null,
    title: null,
    body_ref: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ppr_statements", [row]);
  return row;
}

describe("StatementsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new StatementsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ppr.statements.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedStatements(db);
    const service = new StatementsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new StatementsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Approve emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedStatements(db, { status: "draft" });
    const service = new StatementsService(db);

    const record = await service.approve(CLUB, "user-1", "statements-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.statements.approved"),
    );
  });

  it("Reject emits a approved event", async () => {
    const db = new FakeSqlClient();
    seedStatements(db, { status: "draft" });
    const service = new StatementsService(db);

    const record = await service.reject(CLUB, "user-1", "statements-1");

    assert.equal(record.status, "approved");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.statements.approved"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedStatements(db, { status: "issued" });
    const service = new StatementsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "statements-1", {
          status: "issued",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PPR_ERROR_CODES.STATEMENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedStatements(db, { status: "draft" });
    const service = new StatementsService(db);

    const record = await service.update(CLUB, "user-1", "statements-1", {
      status: "legal_review",
    });

    assert.equal(record.status, "legal_review");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ppr.statements.legal_review"),
    );
  });
});
