import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MatchdayCateringService } from "../../services/matchday-catering.service.ts";
import { NUTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedMatchdayCatering(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "matchday_catering-1",
    club_id: CLUB,
    fixture_id: null,
    meal_type: null,
    serving_time: null,
    status: "planned",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("nutr_matchday_catering", [row]);
  return row;
}

describe("MatchdayCateringService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new MatchdayCateringService(db);

    const record = await service.create(CLUB, "user-1", {
      fixtureId: "test-fixtureId",
      mealType: "test-mealType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "planned");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "nutr.matchday_catering.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedMatchdayCatering(db);
    const service = new MatchdayCateringService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new MatchdayCateringService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedMatchdayCatering(db, { status: "served" });
    const service = new MatchdayCateringService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "matchday_catering-1", {
          status: "served",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === NUTR_ERROR_CODES.MATCHDAY_CATERING_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedMatchdayCatering(db, { status: "planned" });
    const service = new MatchdayCateringService(db);

    const record = await service.update(CLUB, "user-1", "matchday_catering-1", {
      status: "confirmed",
    });

    assert.equal(record.status, "confirmed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "nutr.matchday_catering.confirmed"),
    );
  });
});
