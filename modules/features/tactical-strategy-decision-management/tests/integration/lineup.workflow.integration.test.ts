import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createPgDatabase,
  runWithClubContext,
  type PgDatabase,
} from "../../../../shared/database/index.ts";
import {
  CLUB_A,
  SKIP_REASON,
  createTestDatabase,
  ensureSquadPlayer,
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import { LineupService } from "../../services/lineup.service.ts";

/**
 * Tactical lineup workflow against real Postgres: a structurally
 * valid XI is accepted, malformed lineups are rejected, and a
 * player with a matchday-eligibility blocker (an unresolved
 * injury) cannot be selected.
 */
describe("lineup validation + eligibility (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const ACTOR = "ffffffff-0000-4000-8000-000000000001";
  const PLAN = "55555555-0000-4000-8000-0000000000a1";
  // 11 active starters + 1 substitute + 1 injured player.
  const STARTERS = Array.from(
    { length: 11 },
    (_, i) => `66666666-0000-4000-8000-0000000000${String(i + 1).padStart(2, "0")}`,
  );
  const SUB = "66666666-0000-4000-8000-000000000020";
  const INJURED = "66666666-0000-4000-8000-000000000021";

  function lineupPayload(playerIds: string[], captainId?: string) {
    return {
      starters: playerIds.map((playerId, i) => ({
        playerId,
        position: i === 0 ? "GK" : "CM",
      })),
      substitutes: [{ playerId: SUB, position: "ST" }],
      ...(captainId ? { captainId } : {}),
    };
  }

  before(async () => {
    t = await createTestDatabase("tact-lineup-workflow");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
    for (const id of [...STARTERS, SUB, INJURED]) {
      await ensureSquadPlayer(t, CLUB_A, id);
    }
    await t.owner.query(
      `INSERT INTO tact_game_plans (id, club_id, title, status)
       VALUES ($1, $2, 'Matchday plan', 'draft')`,
      [PLAN, CLUB_A],
    );
    // An unresolved injury blocks matchday selection for INJURED.
    await t.owner.query(
      `INSERT INTO injury_injuries
         (club_id, player_id, occurred_on, location, status)
       VALUES ($1, $2, '2026-08-01', 'Knee', 'rehabilitating')`,
      [CLUB_A, INJURED],
    );
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  const withClub = <T>(fn: (svc: LineupService) => Promise<T>) =>
    runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      return fn(new LineupService(db));
    });

  it("accepts a valid XI with captain and substitutes", async () => {
    const lineup = await withClub((svc) =>
      svc.create(CLUB_A, ACTOR, {
        gamePlanId: PLAN,
        lineup: lineupPayload(STARTERS, STARTERS[0]),
      }),
    );
    assert.equal(lineup.status, "draft");
  });

  it("rejects a lineup without exactly 11 starters", async () => {
    await assert.rejects(
      withClub((svc) =>
        svc.create(CLUB_A, ACTOR, {
          gamePlanId: PLAN,
          lineup: lineupPayload(STARTERS.slice(0, 10)),
        }),
      ),
      /exactly 11 starting players/,
    );
  });

  it("rejects duplicate players and a non-starter captain", async () => {
    const dupes = STARTERS.map((id, i) => ({
      playerId: i === 10 ? STARTERS[0]! : id,
      position: i === 0 ? "GK" : "CM",
    }));
    await assert.rejects(
      withClub((svc) =>
        svc.create(CLUB_A, ACTOR, {
          gamePlanId: PLAN,
          lineup: { starters: dupes },
        }),
      ),
      /more than once/,
    );

    await assert.rejects(
      withClub((svc) =>
        svc.create(CLUB_A, ACTOR, {
          gamePlanId: PLAN,
          lineup: lineupPayload(STARTERS, SUB),
        }),
      ),
      /captain must be one of the starting players/,
    );
  });

  it("blocks selection of a player with an unresolved injury", async () => {
    const withInjured = [...STARTERS.slice(0, 10), INJURED];
    await assert.rejects(
      withClub((svc) =>
        svc.create(CLUB_A, ACTOR, {
          gamePlanId: PLAN,
          lineup: lineupPayload(withInjured),
        }),
      ),
      /not eligible for selection/,
    );
  });
});
