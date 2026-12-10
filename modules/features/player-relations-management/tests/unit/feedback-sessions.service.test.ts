import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { FeedbackSessionsService } from "../../services/feedback-sessions.service.ts";
import { REL_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedFeedbackSessions(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "feedback_sessions-1",
    club_id: CLUB,
    player_id: null,
    held_on: null,
    summary_ref: null,
    status: "scheduled",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("rel_feedback_sessions", [row]);
  return row;
}

describe("FeedbackSessionsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new FeedbackSessionsService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "scheduled");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "rel.feedback_sessions.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedFeedbackSessions(db);
    const service = new FeedbackSessionsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new FeedbackSessionsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedFeedbackSessions(db, { status: "held" });
    const service = new FeedbackSessionsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "feedback_sessions-1", {
          status: "held",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === REL_ERROR_CODES.FEEDBACK_SESSIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedFeedbackSessions(db, { status: "scheduled" });
    const service = new FeedbackSessionsService(db);

    const record = await service.update(CLUB, "user-1", "feedback_sessions-1", {
      status: "held",
    });

    assert.equal(record.status, "held");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "rel.feedback_sessions.held"),
    );
  });
});
