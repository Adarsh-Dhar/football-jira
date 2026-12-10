import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { PlayerRoleService } from "../../services/player-role.service.ts";
import { TACT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const PLAYER = "11111111-1111-4111-8111-111111111111";
const PLAYER2 = "22222222-2222-4222-8222-222222222222";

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
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("tact_game_plans", [row]);
  return row;
}

function seedRole(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "role-1",
    club_id: CLUB,
    game_plan_id: "plan-1",
    player_id: PLAYER,
    role: "captain",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("tact_player_roles", [row]);
  return row;
}

describe("PlayerRoleService", () => {
  it("creates a role on an editable plan and emits a created event", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    const service = new PlayerRoleService(db);

    const role = await service.create(CLUB, "user-1", {
      gamePlanId: "plan-1",
      playerId: PLAYER,
      role: "captain",
    });

    assert.equal(role.role, "captain");
    assert.equal(db.outboxEvents().length, 1);
    assert.equal(db.outboxEvents()[0]!.event_type, "tact.player_role.created");
  });

  it("rejects duplicate player roles within a plan", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedRole(db);
    const service = new PlayerRoleService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          gamePlanId: "plan-1",
          playerId: PLAYER,
          role: "playmaker",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.PLAYER_ROLE_DUPLICATE,
    );
  });

  it("rejects roles on archived plans", async () => {
    const db = new FakeSqlClient();
    seedPlan(db, { status: "archived" });
    const service = new PlayerRoleService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          gamePlanId: "plan-1",
          playerId: PLAYER2,
          role: "winger",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === TACT_ERROR_CODES.PLAYER_ROLE_PLAN_NOT_EDITABLE,
    );
  });

  it("updates a role and emits an updated event", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedRole(db);
    const service = new PlayerRoleService(db);

    const updated = await service.update(CLUB, "user-1", "role-1", {
      role: "vice-captain",
    });

    assert.equal(updated.role, "vice-captain");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "tact.player_role.updated"),
    );
  });
});
