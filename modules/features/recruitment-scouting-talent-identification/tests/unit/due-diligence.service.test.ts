import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DueDiligenceService } from "../../services/due-diligence.service.ts";
import { RECRUIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDueDiligence(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "due_diligence-1",
    club_id: CLUB,
    title: null,
    target_id: null,
    findings: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("recruit_due_diligence", [row]);
  return row;
}

describe("DueDiligenceService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DueDiligenceService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "recruit.due_diligence.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedDueDiligence(db);
    const service = new DueDiligenceService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new DueDiligenceService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedDueDiligence(db, { status: "flagged" });
    const service = new DueDiligenceService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "due_diligence-1", {
          status: "flagged",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === RECRUIT_ERROR_CODES.DUE_DILIGENCE_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedDueDiligence(db, { status: "open" });
    const service = new DueDiligenceService(db);

    const record = await service.update(CLUB, "user-1", "due_diligence-1", {
      status: "cleared",
    });

    assert.equal(record.status, "cleared");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.due_diligence.cleared"),
    );
  });
});
