import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DinnerPlansService } from "../../services/dinner-plans.service.ts";
import { CULTURE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDinnerPlans(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "dinner_plans-1",
    club_id: CLUB,
    event_id: null,
    restaurant: null,
    reservation_ref: null,
    seating: null,
    menu: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("culture_dinner_plans", [row]);
  return row;
}

describe("DinnerPlansService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DinnerPlansService(db);

    const record = await service.create(CLUB, "user-1", {
      eventId: "test-eventId",
      restaurant: "test-restaurant",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "culture.dinner_plans.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedDinnerPlans(db);
    const service = new DinnerPlansService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new DinnerPlansService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedDinnerPlans(db, { status: "done" });
    const service = new DinnerPlansService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "dinner_plans-1", {
          status: "draft",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CULTURE_ERROR_CODES.DINNER_PLANS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedDinnerPlans(db, { status: "draft" });
    const service = new DinnerPlansService(db);

    const record = await service.update(CLUB, "user-1", "dinner_plans-1", {
      status: "booked",
    });

    assert.equal(record.status, "booked");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "culture.dinner_plans.booked"),
    );
  });
});
