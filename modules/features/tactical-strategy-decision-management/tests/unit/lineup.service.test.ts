import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { LineupService } from "../../services/lineup.service.ts";
import { TACT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";
import type {
  MatchdayEligibility,
} from "../../../shared/eligibility/matchday-eligibility.ts";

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

// ---------------------------------------------------------------
// Structured lineup validation
// ---------------------------------------------------------------

const PLAYER_IDS = Array.from(
  { length: 16 },
  (_, i) =>
    `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
);

function seedSquad(db: FakeSqlClient, ids: string[] = PLAYER_IDS) {
  db.seed(
    "squad_players",
    ids.map((id) => ({ id, club_id: CLUB, status: "active" })),
  );
}

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    formation: "4-3-3",
    starters: PLAYER_IDS.slice(0, 11).map((playerId, i) => ({
      playerId,
      position: i === 0 ? "GK" : "CM",
      x: 50,
      y: 50,
    })),
    substitutes: PLAYER_IDS.slice(11, 16).map((playerId) => ({
      playerId,
      role: "sub",
    })),
    captainId: PLAYER_IDS[1],
    notes: "High press",
    ...overrides,
  };
}

function stubEligibility(
  result: Partial<{
    eligible: boolean;
    blockers: MatchdayEligibility["blockers"];
  }> = {},
) {
  return {
    async evaluate(): Promise<MatchdayEligibility> {
      return {
        playerId: "",
        eligible: result.eligible ?? true,
        verified: true,
        canFinalize: result.eligible ?? true,
        blockers: result.blockers ?? [],
        warnings: [],
        unchecked: [],
        fixtureDate: null,
        competitionId: null,
        evaluatedAt: new Date().toISOString(),
      };
    },
  };
}

function isValidationError(error: unknown) {
  return (
    error instanceof HttpError &&
    error.code === TACT_ERROR_CODES.VALIDATION_ERROR
  );
}

describe("LineupService structured validation", () => {
  it("accepts a complete valid lineup", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedSquad(db);
    const service = new LineupService(db, stubEligibility());

    const lineup = await service.create(CLUB, "user-1", {
      gamePlanId: "plan-1",
      lineup: validPayload(),
    });

    assert.equal(lineup.status, "draft");
    const stored = db.tables.tact_lineups[0]!;
    const storedLineup =
      typeof stored.lineup === "string"
        ? (JSON.parse(stored.lineup) as { starters: unknown[] })
        : (stored.lineup as { starters: unknown[] });
    assert.equal(storedLineup.starters.length, 11);
  });

  it("rejects fewer than 11 starters", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedSquad(db);
    const service = new LineupService(db, stubEligibility());

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          gamePlanId: "plan-1",
          lineup: validPayload({
            starters: validPayload().starters.slice(0, 10),
          }),
        }),
      isValidationError,
    );
  });

  it("rejects duplicate players across starters and substitutes", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedSquad(db);
    const service = new LineupService(db, stubEligibility());

    const payload = validPayload();
    payload.substitutes = [{ playerId: PLAYER_IDS[0], role: "sub" }];

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          gamePlanId: "plan-1",
          lineup: payload,
        }),
      isValidationError,
    );
  });

  it("rejects two goalkeepers in the starting XI", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedSquad(db);
    const service = new LineupService(db, stubEligibility());

    const payload = validPayload();
    payload.starters = payload.starters.map((s, i) =>
      i === 1 ? { ...s, position: "GK" } : s,
    );

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          gamePlanId: "plan-1",
          lineup: payload,
        }),
      isValidationError,
    );
  });

  it("rejects players outside the club squad", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedSquad(db, PLAYER_IDS.slice(1));
    const service = new LineupService(db, stubEligibility());

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          gamePlanId: "plan-1",
          lineup: validPayload(),
        }),
      isValidationError,
    );
  });

  it("rejects players with eligibility blockers", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedSquad(db);
    const service = new LineupService(db, stubEligibility({
      eligible: false,
      blockers: [
        {
          code: "injury_open",
          severity: "blocker",
          source: "injury",
          message: "Open injury without clearance",
        },
      ],
    }));

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          gamePlanId: "plan-1",
          lineup: validPayload(),
        }),
      isValidationError,
    );
  });

  it("rejects a captain who is not a starter", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedSquad(db);
    const service = new LineupService(db, stubEligibility());

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          gamePlanId: "plan-1",
          lineup: validPayload({ captainId: PLAYER_IDS[15] }),
        }),
      isValidationError,
    );
  });

  it("validates lineup updates the same way", async () => {
    const db = new FakeSqlClient();
    seedPlan(db);
    seedSquad(db);
    seedLineup(db);
    const service = new LineupService(db, stubEligibility());

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "lu-1", {
          lineup: validPayload({
            starters: validPayload().starters.slice(0, 9),
          }),
        }),
      isValidationError,
    );
  });
});
