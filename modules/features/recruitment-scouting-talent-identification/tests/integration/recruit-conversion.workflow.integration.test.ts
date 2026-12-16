import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createPgDatabase,
  runWithClubContext,
  type PgDatabase,
} from "../../../../shared/database/index.ts";
import {
  CLUB_A,
  CLUB_B,
  SKIP_REASON,
  createTestDatabase,
  ensureSquadPlayer,
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import { TargetsService } from "../../services/targets.service.ts";
import { PlayerProfileService } from "../../../squad-player-coordination/services/player-profile.service.ts";

/**
 * Recruitment conversion workflow against real Postgres: a recruit
 * target walks to 'signed', is linked to a real squad player, and
 * the Player 360 profile then exposes the recruitment history -
 * but only to callers holding the recruiting module's restricted
 * read permission. Club isolation is verified throughout.
 */
describe("recruit conversion + Player 360 (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const PLAYER = "77777777-0000-4000-8000-0000000000a1";
  const ACTOR = "ffffffff-0000-4000-8000-000000000001";

  before(async () => {
    t = await createTestDatabase("recruit-conversion-workflow");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
    await ensureSquadPlayer(t, CLUB_A, PLAYER);
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  const withClub = <T>(
    clubId: string,
    fn: (targets: TargetsService, profiles: PlayerProfileService) => Promise<T>,
  ) =>
    runWithClubContext(clubId, async () => {
      const db = await app.factory();
      return fn(new TargetsService(db), new PlayerProfileService(db));
    });

  it("links only signed targets to squad players", async () => {
    const target = await withClub(CLUB_A, (targets) =>
      targets.create(CLUB_A, ACTOR, {
        title: "Highly-rated winger",
        position: "RW",
        currentClub: "Rival FC",
      }),
    );
    assert.equal(target.status, "discovered");

    // An unsigned target cannot be converted.
    await assert.rejects(
      withClub(CLUB_A, (targets) =>
        targets.linkPlayer(CLUB_A, ACTOR, target.id, PLAYER),
      ),
      /signed recruit target/i,
    );

    // Walk the pipeline to signed, then convert.
    const signed = await withClub(CLUB_A, async (targets) => {
      let current = target;
      for (const status of ["monitoring", "shortlisted", "signed"] as const) {
        current = await targets.update(CLUB_A, ACTOR, current.id, { status });
      }
      return current;
    });
    assert.equal(signed.status, "signed");

    const linked = await withClub(CLUB_A, (targets) =>
      targets.linkPlayer(CLUB_A, ACTOR, target.id, PLAYER),
    );
    assert.equal(linked.squadPlayerId, PLAYER);

    // A squad player can only be linked to one target.
    const second = await withClub(CLUB_A, (targets) =>
      targets.create(CLUB_A, ACTOR, { title: "Second target" }),
    );
    await withClub(CLUB_A, async (targets) => {
      await targets.update(CLUB_A, ACTOR, second.id, { status: "signed" });
    });
    await assert.rejects(
      withClub(CLUB_A, (targets) =>
        targets.linkPlayer(CLUB_A, ACTOR, second.id, PLAYER),
      ),
      /already linked/i,
    );
  });

  it("surfaces recruitment history in Player 360 for permitted readers", async () => {
    const target = await t.owner.query(
      `SELECT id FROM recruit_targets
       WHERE club_id = $1 AND squad_player_id = $2`,
      [CLUB_A, PLAYER],
    );
    assert.equal(target.rows.length, 1);

    const profile = await withClub(CLUB_A, (_, profiles) =>
      profiles.getProfile(CLUB_A, PLAYER, [
        "squad.players.read",
        "recruit.restricted.targets.read",
      ]),
    );
    const history = profile.sections.recruitmentHistory as {
      id: string;
      title: string;
    }[];
    assert.equal(history.length, 1);
    assert.equal(history[0]!.id, target.rows[0].id);
    assert.equal(history[0]!.title, "Highly-rated winger");
  });

  it("hides restricted recruitment history without the grant", async () => {
    const profile = await withClub(CLUB_A, (_, profiles) =>
      profiles.getProfile(CLUB_A, PLAYER, ["squad.players.read"]),
    );
    // The section key is omitted entirely - its existence is not leaked.
    assert.equal("recruitmentHistory" in profile.sections, false);
  });

  it("gates restricted medical sections behind their own permission", async () => {
    await t.owner.query(
      `INSERT INTO injury_injuries
         (club_id, player_id, occurred_on, location, status)
       VALUES ($1, $2, '2026-08-01', 'Ankle', 'rehabilitating')`,
      [CLUB_A, PLAYER],
    );

    const withoutGrant = await withClub(CLUB_A, (_, profiles) =>
      profiles.getProfile(CLUB_A, PLAYER, ["squad.players.read"]),
    );
    assert.equal("injuries" in withoutGrant.sections, false);
    assert.equal("injuryClearances" in withoutGrant.sections, false);

    const withGrant = await withClub(CLUB_A, (_, profiles) =>
      profiles.getProfile(CLUB_A, PLAYER, [
        "squad.players.read",
        "injury.restricted.injuries.read",
        "injury.restricted.clearances.read",
      ]),
    );
    const injuries = withGrant.sections.injuries as unknown[];
    assert.equal(injuries.length, 1);
    assert.equal("injuryClearances" in withGrant.sections, true);
  });

  it("enforces club isolation on targets and profiles", async () => {
    const listB = await withClub(CLUB_B, (targets) =>
      targets.list(CLUB_B, {}),
    );
    assert.equal(listB.data.length, 0);

    await assert.rejects(
      withClub(CLUB_B, (_, profiles) =>
        profiles.getProfile(CLUB_B, PLAYER, ["squad.players.read"]),
      ),
    );
  });
});
