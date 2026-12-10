import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MentoringService } from "../../services/mentoring.service.ts";
import { REL_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedMentoring(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "mentoring-1",
    club_id: CLUB,
    mentor_id: null,
    mentee_id: null,
    starts_on: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("rel_mentoring", [row]);
  return row;
}

describe("MentoringService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new MentoringService(db);

    const record = await service.create(CLUB, "user-1", {
      mentorId: "test-mentorId",
      menteeId: "test-menteeId",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "rel.mentoring.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedMentoring(db);
    const service = new MentoringService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new MentoringService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedMentoring(db, { status: "ended" });
    const service = new MentoringService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "mentoring-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === REL_ERROR_CODES.MENTORING_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedMentoring(db, { status: "active" });
    const service = new MentoringService(db);

    const record = await service.update(CLUB, "user-1", "mentoring-1", {
      status: "ended",
    });

    assert.equal(record.status, "ended");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "rel.mentoring.ended"),
    );
  });
});
