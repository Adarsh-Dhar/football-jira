import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { LineupService } from "../../services/lineup.service.ts";
import { TACT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedPlan(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "plan-1",
    club_id: CLUB,
    fixture_id: null,
    title: "High press plan",
    formation: "4-3-3",
    status: "approved",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("tact_game_plans", [row]);
  return row;
}

function seedLineup(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "lu-1",
    club_id: CLUB,
    game_plan_id: "plan-1",
    lineup: { starting: ["p1", "p2"], bench: ["p3"] },
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("tact_lineups", [row]);
  return row;
}

describe("LineupService", () => {
  it("creates a draft lineup and emits a created event", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    const service = new LineupService(db);

    const lineup = await service.create(CLUB, "user-1", {
      gamePlanId: "plan-1",
      lineup: { starting: ["p1"] },
    });

    assert.equal(lineup.status, "draft");
    assert.equal(lineup.gamePlanId, "plan-1");
    assert.equal(db.outboxEvents().length, 1);
    assert.equal(db.outboxEvents()[0]!.event_type, "tact.lineup.created");
  });

  it("confirms a draft lineup and emits a confirmed event", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedLineup(db);
    const service = new LineupService(db);

    const lineup = await service.approve(CLUB, "user-1", "lu-1");

    assert.equal(lineup.status, "confirmed");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "tact.lineup.confirmed"),
    );
  });

  it("rejects a confirmed lineup back to draft", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedLineup(db, { status: "confirmed" });
    const service = new LineupService(db);

    const lineup = await service.reject(CLUB, "user-1", "lu-1");

    assert.equal(lineup.status, "draft");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "tact.lineup.rejected"),
    );
  });

  it("rejects lineups on archived plans", async () => {
    const db = new FakeSqlClient();
    seedPlan(db, { status: "archived" });
    const service = new LineupService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          gamePlanId: "plan-1",
          lineup: {},
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.LINEUP_PLAN_NOT_EDITABLE,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedLineup(db, { status: "confirmed" });
    const service = new LineupService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "lu-1", {
          status: "confirmed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.LINEUP_INVALID_TRANSITION,
    );
  });
});
