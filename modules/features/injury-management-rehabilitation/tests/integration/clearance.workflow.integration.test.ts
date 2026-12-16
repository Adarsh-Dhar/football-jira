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
import { InjuryService } from "../../services/injury.service.ts";
import { ClearanceService } from "../../services/clearance.service.ts";

/**
 * Injury-to-clearance lifecycle against real Postgres: report an
 * injury, raise a clearance request against it, approve the request
 * (status -> cleared with cleared_on stamped), and verify duplicate
 * pending clearances and cross-player requests are rejected.
 */
describe("injury clearance workflow (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const PLAYER = "22222222-0000-4000-8000-0000000000a1";
  const OTHER_PLAYER = "22222222-0000-4000-8000-0000000000a2";
  const ACTOR = "ffffffff-0000-4000-8000-000000000001";

  before(async () => {
    t = await createTestDatabase("injury-clearance-workflow");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
    await ensureSquadPlayer(t, CLUB_A, PLAYER);
    await ensureSquadPlayer(t, CLUB_A, OTHER_PLAYER);
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  const withClub = <T>(
    fn: (
      injuries: InjuryService,
      clearances: ClearanceService,
    ) => Promise<T>,
  ) =>
    runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      return fn(new InjuryService(db), new ClearanceService(db));
    });

  it("walks injury -> clearance request -> cleared", async () => {
    const { injury, clearance } = await withClub(async (injuries, clearances) => {
      const injury = await injuries.create(CLUB_A, ACTOR, {
        playerId: PLAYER,
        occurredOn: "2026-08-01",
        location: "Left hamstring",
        classificationRef: "grade-1",
      });
      const clearance = await clearances.create(CLUB_A, ACTOR, {
        injuryId: injury.id,
        playerId: PLAYER,
      });
      return { injury, clearance };
    });

    assert.equal(injury.status, "reported");
    assert.equal(clearance.status, "pending");

    const approved = await withClub((_, clearances) =>
      clearances.approve(CLUB_A, ACTOR, clearance.id),
    );
    assert.equal(approved.status, "cleared");
    assert.ok(approved.clearedOn);

    const row = await t.owner.query(
      `SELECT status, cleared_on FROM injury_clearances WHERE id = $1`,
      [clearance.id],
    );
    assert.equal(row.rows[0].status, "cleared");
    assert.ok(row.rows[0].cleared_on);
  });

  it("rejects duplicate pending clearances and mismatched players", async () => {
    const injuryId = await withClub(async (injuries, clearances) => {
      const injury = await injuries.create(CLUB_A, ACTOR, {
        playerId: OTHER_PLAYER,
        occurredOn: "2026-08-05",
      });

      // A clearance cannot be raised for a different player.
      await assert.rejects(
        clearances.create(CLUB_A, ACTOR, {
          injuryId: injury.id,
          playerId: PLAYER,
        }),
        /does not match|playerId/,
      );

      await clearances.create(CLUB_A, ACTOR, {
        injuryId: injury.id,
        playerId: OTHER_PLAYER,
      });

      // A second pending clearance for the same injury is a duplicate.
      await assert.rejects(
        clearances.create(CLUB_A, ACTOR, {
          injuryId: injury.id,
          playerId: OTHER_PLAYER,
        }),
        /already exists/,
      );

      return injury.id;
    });
    assert.ok(injuryId);
  });
});
