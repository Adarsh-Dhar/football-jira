import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ReviewMeetingService } from "../../services/review-meeting.service.ts";
import { PERF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("ReviewMeetingService", () => {
  it("schedules and holds a review meeting", async () => {
    const db = new FakeSqlClient();
    const service = new ReviewMeetingService(db);

    const meeting = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      meetingOn: "2026-03-15",
      summary: "Quarterly performance review",
    });
    assert.equal(meeting.status, "scheduled");

    const held = await service.update(CLUB, "user-1", meeting.id, {
      status: "held",
    });
    assert.equal(held.status, "held");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "perf.review_meeting.held"),
    );
  });

  it("rejects edits after the meeting is held", async () => {
    const db = new FakeSqlClient();
    const service = new ReviewMeetingService(db);

    const meeting = await service.create(CLUB, "user-1", {
      meetingOn: "2026-03-15",
    });
    await service.update(CLUB, "user-1", meeting.id, {
      status: "held",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", meeting.id, {
          summary: "Late notes",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          PERF_ERROR_CODES.REVIEW_MEETING_INVALID_TRANSITION,
    );
  });
});
