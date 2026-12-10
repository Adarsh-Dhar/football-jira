import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { VideoSessionService } from "../../services/video-session.service.ts";
import { TACT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSession(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "vs-1",
    club_id: CLUB,
    title: "Post-match review",
    scheduled_at: "2026-03-01T18:00:00.000Z",
    audience: "first-team",
    status: "planned",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("tact_video_sessions", [row]);
  return row;
}

describe("VideoSessionService", () => {
  it("creates a planned session and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new VideoSessionService(db);

    const session = await service.create(CLUB, "user-1", {
      title: "Post-match review",
      scheduledAt: "2026-03-01T18:00:00.000Z",
      audience: "first-team",
    });

    assert.equal(session.status, "planned");
    assert.equal(db.outboxEvents().length, 1);
    assert.equal(
      db.outboxEvents()[0]!.event_type,
      "tact.video_session.created",
    );
  });

  it("marks a session held and emits a held event", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    const service = new VideoSessionService(db);

    const session = await service.update(CLUB, "user-1", "vs-1", {
      status: "held",
    });

    assert.equal(session.status, "held");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "tact.video_session.held"),
    );
  });

  it("reopens a held session", async () => {
    const db = new FakeSqlClient();
    seedSession(db, { status: "held" });
    const service = new VideoSessionService(db);

    const session = await service.update(CLUB, "user-1", "vs-1", {
      status: "planned",
    });

    assert.equal(session.status, "planned");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "tact.video_session.reopened"),
    );
  });

  it("rejects invalid status values", async () => {
    const db = new FakeSqlClient();
    seedSession(db);
    const service = new VideoSessionService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "vs-1", {
          status: "cancelled",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.VALIDATION_ERROR,
    );
  });
});
