import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AppealDeadlinesService } from "../../services/appeal-deadlines.service.ts";
import { COMP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAppealDeadlines(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "appeal_deadlines-1",
    club_id: CLUB,
    notice_id: null,
    due_on: null,
    status: "open",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("comp_appeal_deadlines", [row]);
  return row;
}

describe("AppealDeadlinesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new AppealDeadlinesService(db);

    const record = await service.create(CLUB, "user-1", {
      noticeId: "test-noticeId",
      dueOn: "test-dueOn",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "open");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "comp.appeal_deadlines.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedAppealDeadlines(db);
    const service = new AppealDeadlinesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AppealDeadlinesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedAppealDeadlines(db, { status: "expired" });
    const service = new AppealDeadlinesService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "appeal_deadlines-1", {
          status: "open",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COMP_ERROR_CODES.APPEAL_DEADLINES_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedAppealDeadlines(db, { status: "open" });
    const service = new AppealDeadlinesService(db);

    const record = await service.update(CLUB, "user-1", "appeal_deadlines-1", {
      status: "submitted",
    });

    assert.equal(record.status, "submitted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "comp.appeal_deadlines.submitted"),
    );
  });
});
