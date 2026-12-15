import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MatchdaySquadService } from "../../services/matchday-squad.service.ts";
import type {
  MatchdayEligibility,
  MatchdayEligibilityChecker,
} from "../../../../shared/eligibility/matchday-eligibility.ts";
import { FIXTURE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const PLAYER = "11111111-1111-4111-8111-111111111111";

interface StubOptions {
  blocked?: Record<string, MatchdayEligibility["blockers"]>;
  /** Simulate incomplete verification (unchecked sources). */
  unverified?: Record<string, string[]>;
}

/** Eligibility stub: everyone is eligible unless listed as blocked. */
function checker(
  blockedOrOptions:
    | Record<string, MatchdayEligibility["blockers"]>
    | StubOptions = {},
): MatchdayEligibilityChecker {
  const options: StubOptions =
    "blocked" in blockedOrOptions || "unverified" in blockedOrOptions
      ? (blockedOrOptions as StubOptions)
      : { blocked: blockedOrOptions as Record<string, MatchdayEligibility["blockers"]> };
  const blocked = options.blocked ?? {};
  const unverified = options.unverified ?? {};
  return {
    async evaluate(_clubId, playerId) {
      const blockers = blocked[playerId] ?? [];
      const unchecked = unverified[playerId] ?? [];
      const eligible = blockers.length === 0;
      const verified = unchecked.length === 0;
      return {
        playerId,
        eligible,
        verified,
        canFinalize: verified && eligible,
        blockers,
        warnings: [],
        unchecked,
        fixtureDate: "2026-03-01",
        competitionId: null,
        evaluatedAt: "2026-02-01T00:00:00.000Z",
      };
    },
  };
}

function seedFixture(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  db.seed("fixt_fixtures", [
    {
      id: "fx-1",
      club_id: CLUB,
      competition_id: null,
      opponent: "Rivals FC",
      kickoff_at: "2026-03-01T15:00:00.000Z",
      venue: null,
      home_away: "home",
      status: "scheduled",
      created_at: "2026-02-01T00:00:00.000Z",
      updated_at: "2026-02-01T00:00:00.000Z",
      ...overrides,
    },
  ]);
}

describe("MatchdaySquadService", () => {
  it("selects a player for a scheduled fixture", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new MatchdaySquadService(db, checker());

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
      role: "captain",
    });

    assert.equal(selection.approvalStatus, "pending");
    assert.equal(selection.status, "selected");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "fixt.matchday_squad.selected"),
    );
  });

  it("rejects duplicate selections for the same player+fixture", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new MatchdaySquadService(db, checker());

    await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          fixtureId: "fx-1",
          playerId: PLAYER,
        }),
      HttpError,
    );
  });

  it("rejects selections for played fixtures", async () => {
    const db = new FakeSqlClient();
    seedFixture(db, { status: "played" });
    const service = new MatchdaySquadService(db, checker());

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          fixtureId: "fx-1",
          playerId: PLAYER,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_FIXTURE_NOT_SELECTABLE,
    );
  });

  it("approves a pending selection", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new MatchdaySquadService(db, checker());

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });

    const approved = await service.approve(
      CLUB,
      "approver-1",
      selection.id,
    );

    assert.equal(approved.approvalStatus, "approved");
    assert.equal(approved.reviewedBy, "approver-1");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "fixt.matchday_squad.approved"),
    );
  });

  it("rejects a pending selection and excludes the player", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new MatchdaySquadService(db, checker());

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });

    const rejected = await service.reject(
      CLUB,
      "approver-1",
      selection.id,
    );

    assert.equal(rejected.approvalStatus, "rejected");
    assert.equal(rejected.status, "excluded");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "fixt.matchday_squad.rejected"),
    );
  });

  it("cannot approve twice", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new MatchdaySquadService(db, checker());

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });
    await service.approve(CLUB, "approver-1", selection.id);

    await assert.rejects(
      () => service.approve(CLUB, "approver-1", selection.id),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_INVALID_TRANSITION,
    );
  });
  it("blocks selecting an ineligible player and explains why", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new MatchdaySquadService(
      db,
      checker({
        [PLAYER]: [
          {
            code: "ACTIVE_SUSPENSION",
            severity: "blocker",
            source: "suspension",
            message: "Serving an active suspension in League (red card).",
          },
        ],
      }),
    );

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", { fixtureId: "fx-1", playerId: PLAYER }),
      (error: unknown) => {
        assert.ok(error instanceof HttpError);
        assert.equal(
          error.code,
          FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_PLAYER_INELIGIBLE,
        );
        const details = error.details as { blockers: { code: string }[] };
        assert.equal(details.blockers[0]?.code, "ACTIVE_SUSPENSION");
        return true;
      },
    );
    assert.equal(db.tables.fixt_matchday_squads.length, 0);
  });

  it("still allows excluding an ineligible player", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = new MatchdaySquadService(
      db,
      checker({
        [PLAYER]: [
          {
            code: "INJURY_NOT_CLEARED",
            severity: "blocker",
            source: "injury",
            message: "Open injury (assessing) without medical clearance.",
          },
        ],
      }),
    );

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
      status: "excluded",
    });
    assert.equal(selection.status, "excluded");
  });

  it("re-checks eligibility at approval time", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const blocked: Record<string, MatchdayEligibility["blockers"]> = {};
    const service = new MatchdaySquadService(db, checker(blocked));

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });

    // The player is injured after selection, before approval.
    blocked[PLAYER] = [
      {
        code: "MEDICAL_CLEARANCE_WITHHELD",
        severity: "blocker",
        source: "injury",
        message: "A clinician has withheld medical clearance.",
      },
    ];

    await assert.rejects(
      () => service.approve(CLUB, "user-1", selection.id),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_PLAYER_INELIGIBLE,
    );
  });

  it("blocks approval when eligibility is eligible but unverified", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    // No blockers, but mandatory verification could not complete
    // (e.g. competition rules unresolved). Drafting is allowed;
    // final approval is not.
    const service = new MatchdaySquadService(
      db,
      checker({ unverified: { [PLAYER]: ["competition_rules"] } }),
    );

    const selection = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });
    assert.equal(selection.approvalStatus, "pending");

    await assert.rejects(
      () => service.approve(CLUB, "approver-1", selection.id),
      (error: unknown) => {
        assert.ok(error instanceof HttpError);
        assert.equal(
          error.code,
          FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_PLAYER_INELIGIBLE,
        );
        const details = error.details as { unchecked: string[] };
        assert.ok(details.unchecked.includes("competition_rules"));
        return true;
      },
    );
  });
});
