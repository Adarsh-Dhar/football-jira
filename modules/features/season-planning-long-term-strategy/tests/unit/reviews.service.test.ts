import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ReviewsService } from "../../services/reviews.service.ts";
import { SEASON_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedReviews(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "reviews-1",
    club_id: CLUB,
    title: null,
    season_id: null,
    review_type: null,
    findings: null,
    status: "scheduled",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("season_reviews", [row]);
  return row;
}

describe("ReviewsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ReviewsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "scheduled");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "season.reviews.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedReviews(db);
    const service = new ReviewsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ReviewsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Complete emits a completed event", async () => {
    const db = new FakeSqlClient();
    seedReviews(db, { status: "scheduled" });
    const service = new ReviewsService(db);

    const record = await service.complete(CLUB, "user-1", "reviews-1");

    assert.equal(record.status, "completed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "season.reviews.completed"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedReviews(db, { status: "completed" });
    const service = new ReviewsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "reviews-1", {
          status: "scheduled",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SEASON_ERROR_CODES.REVIEWS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedReviews(db, { status: "scheduled" });
    const service = new ReviewsService(db);

    const record = await service.update(CLUB, "user-1", "reviews-1", {
      status: "completed",
    });

    assert.equal(record.status, "completed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "season.reviews.completed"),
    );
  });
});
