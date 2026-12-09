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
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import { PlayerService } from "../../services/player.service.ts";
import { GuardianService } from "../../services/guardian.service.ts";
import { ConsentService } from "../../services/consent.service.ts";
import type { AuthPrincipal } from "../../middleware/authenticate.ts";

const ACTOR = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

const staff = (clubId: string): AuthPrincipal => ({
  userId: ACTOR,
  clubId,
  permissions: ["academy.players.read", "academy.players.create"],
});

describe("Academy players, guardians and consents (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;
  let players: PlayerService;
  let guardians: GuardianService;
  let consents: ConsentService;

  // Everything a request does happens inside its club context, exactly
  // as requireClubContext() arranges for real requests.
  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("academy");
    app = createPgDatabase({
      url: t.appUrl,
      max: 5,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 10_000,
      idleInTransactionTimeoutMs: 10_000,
    });
    const db = await app.factory();
    players = new PlayerService(db);
    guardians = new GuardianService(db);
    consents = new ConsentService(db);
  });

  after(async () => {
    await app?.close();
    await t?.drop();
  });

  let playerId = "";
  let guardianId = "";
  let consentId = "";

  it("creates a player with a guardian in one transaction and writes outbox events", async () => {
    const created = await as(CLUB_A, () =>
      players.create(CLUB_A, ACTOR, {
        firstName: "Ada",
        lastName: "Lovelace",
        dateOfBirth: "2012-03-04",
        gender: "female",
        guardian: {
          firstName: "Byron",
          lastName: "Lovelace",
          email: "byron@example.com",
          relationship: "parent",
          canConsent: true,
        },
      } as never),
    );
    playerId = created.id;
    assert.equal(created.firstName, "Ada");
    assert.equal(created.dateOfBirth, "2012-03-04"); // no time-zone shift

    const outbox = await t.owner.query<{ event_name: string }>(
      "SELECT event_name FROM event_outbox WHERE club_id = $1 ORDER BY created_at",
      [CLUB_A],
    );
    assert.ok(outbox.rowCount! >= 2, "player + guardian events committed with the data");
  });

  it("reads the player back and lists it", async () => {
    const got = await as(CLUB_A, () => players.get(CLUB_A, playerId));
    assert.equal(got.lastName, "Lovelace");

    const list = await as(CLUB_A, () =>
      players.list(CLUB_A, staff(CLUB_A), { page: 1, limit: 10 } as never),
    );
    assert.ok(list.meta.total >= 1);
  });

  it("finds the linked guardian and its players", async () => {
    const link = await t.owner.query<{ guardian_id: string }>(
      "SELECT guardian_id FROM player_guardians WHERE player_id = $1",
      [playerId],
    );
    assert.equal(link.rowCount, 1);
    guardianId = link.rows[0]!.guardian_id;

    const theirPlayers = await as(CLUB_A, () =>
      guardians.getPlayers(CLUB_A, guardianId),
    );
    assert.equal(JSON.stringify(theirPlayers).includes(playerId), true);
  });

  it("runs the consent lifecycle: request -> approve -> valid -> withdraw -> history", async () => {
    const req = await as(CLUB_A, () =>
      consents.createRequest(CLUB_A, ACTOR, {
        playerId,
        guardianId,
        consentType: "photo",
        purpose: "Match day photography",
        version: "v1",
      }),
    );
    consentId = req.id;
    assert.equal(req.status, "pending");

    const approved = await as(CLUB_A, () =>
      consents.approve(CLUB_A, ACTOR, consentId, "ok"),
    );
    assert.equal(approved.status, "granted");

    const valid = await as(CLUB_A, () =>
      consents.checkValidity(CLUB_A, {
        playerId,
        consentType: "photo",
        purpose: "Match day photography",
      }),
    );
    assert.equal(JSON.stringify(valid).includes("true"), true);

    const withdrawn = await as(CLUB_A, () =>
      consents.withdraw(CLUB_A, ACTOR, consentId, "changed mind"),
    );
    assert.equal(withdrawn.status, "withdrawn");

    const history = await as(CLUB_A, () =>
      consents.getHistory(CLUB_A, consentId),
    );
    const actions = JSON.stringify(history);
    for (const a of ["requested", "approved", "withdrawn"]) {
      assert.ok(actions.includes(a), `history has ${a}`);
    }
  });

  it("accepts the 'trial' status added by migration 031", async () => {
    const trial = await as(CLUB_A, () =>
      players.create(CLUB_A, ACTOR, {
        firstName: "Tia",
        lastName: "Trial",
        dateOfBirth: "2013-06-01",
        status: "trial",
      } as never),
    );
    assert.equal(trial.status, "trial");
  });

  it("applies an allowed status transition", async () => {
    const updated = await as(CLUB_A, () =>
      players.updateStatus(CLUB_A, ACTOR, playerId, "inactive", "injury break"),
    );
    assert.equal(updated.status, "inactive");
  });

  it("another club cannot see or change this club's player", async () => {
    await assert.rejects(
      as(CLUB_B, () => players.get(CLUB_B, playerId)),
      /not found|Player/i,
    );
    // Even if a repository forgot its club filter, the database refuses:
    const direct = await as(CLUB_B, async () => {
      const db = await app.factory();
      return db.query("SELECT * FROM academy_players WHERE id = $1", [playerId]);
    });
    assert.equal(direct.rowCount, 0);

    const list = await as(CLUB_B, () =>
      players.list(CLUB_B, staff(CLUB_B), { page: 1, limit: 10 } as never),
    );
    assert.equal(list.meta.total, 0);
  });

  it("rolls the whole create back when part of it fails", async () => {
    const before = await t.owner.query("SELECT 1 FROM academy_players");
    await assert.rejects(
      as(CLUB_A, () =>
        players.create(CLUB_A, ACTOR, {
          firstName: "Half",
          lastName: "Written",
          dateOfBirth: "2012-01-01",
          guardian: {
            firstName: "X",
            lastName: "Y",
            relationship: "not-a-relationship", // violates the CHECK
          },
        } as never),
      ),
    );
    const after = await t.owner.query("SELECT 1 FROM academy_players");
    assert.equal(after.rowCount, before.rowCount);
  });
});
