import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MatchdaySquadService } from "../../services/matchday-squad.service.ts";
import type { FormationDefinition } from "../../utils/formations.ts";
import type {
  MatchdayEligibility,
  MatchdayEligibilityChecker,
} from "../../../../shared/eligibility/matchday-eligibility.ts";
import { FIXTURE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const PLAYER = "11111111-1111-4111-8111-111111111111";

/**
 * Two-slot test formation injected into the service so team-sheet
 * tests do not need a full XI. Production uses the built-in
 * FORMATION_CATALOGUE (4-4-2, 4-3-3, 3-5-2, 4-2-3-1).
 */
const TEST_FORMATIONS: readonly FormationDefinition[] = [
  {
    name: "test",
    rows: [["GK"], ["ST"]],
    slots: [
      { label: "GK", role: "GK" },
      { label: "ST", role: "ST" },
    ],
    starterCount: 2,
    roles: ["GK", "ST"],
  },
];

function squadService(
  db: FakeSqlClient,
  elig: MatchdayEligibilityChecker = checker(),
): MatchdaySquadService {
  return new MatchdaySquadService(db, elig, TEST_FORMATIONS);
}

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
    const service = squadService(db, checker());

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
    const service = squadService(db, checker());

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
    const service = squadService(db, checker());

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
    const service = squadService(db, checker());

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
    const service = squadService(db, checker());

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
    const service = squadService(db, checker());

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
    const service = squadService(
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
    const service = squadService(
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
    const service = squadService(db, checker(blocked));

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
    const service = squadService(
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

  // -------------------------------------------- team sheet ------

  const PLAYER_B = "22222222-2222-4222-8222-222222222222";

  /** Recorded squad_players positions used by slot validation. */
  function seedPositions(
    db: FakeSqlClient,
    positions: Record<string, string>,
  ) {
    db.seed(
      "squad_players",
      Object.entries(positions).map(([id, position]) => ({
        id,
        club_id: CLUB,
        position,
      })),
    );
  }

  function seedCompetitionFixture(db: FakeSqlClient) {
    db.seed("fixt_competitions", [
      {
        id: "comp-1",
        club_id: CLUB,
        name: "League One",
        season: "2025/26",
        competition_type: "league",
        status: "active",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
    ]);
    seedFixture(db, { competition_id: "comp-1" });
    // Low squad-size bounds so two players satisfy the competition
    // rule instead of the football defaults.
    db.seed("comp_competition_rules", [
      {
        id: "rule-1",
        club_id: CLUB,
        competition: "League One",
        competition_id: "comp-1",
        rule_key: "squad.size",
        version: "1",
        rule_data: { min: 2, max: 30 },
        status: "active",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
    ]);
  }

  async function seedTwoPlayers(
    service: MatchdaySquadService,
    db: FakeSqlClient,
  ) {
    // The test formation is GK + ST, so the players' recorded
    // positions must match the slots they hold at finalisation.
    seedPositions(db, { [PLAYER]: "GK", [PLAYER_B]: "ST" });
    const a = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
      role: "GK",
    });
    const b = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER_B,
      role: "ST",
    });
    return { a, b };
  }

  it("saves and reloads a team sheet formation", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = squadService(db, checker());

    const sheet = await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });
    assert.equal(sheet.formation, "test");
    // The starter count is derived from the server catalogue, not
    // supplied by the client.
    assert.equal(sheet.starterCount, 2);
    assert.equal(sheet.status, "draft");

    const loaded = await service.getTeamSheet(CLUB, "fx-1");
    assert.equal(loaded?.formation, "test");
  });

  it("rejects a formation outside the server catalogue", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = squadService(db, checker());

    await assert.rejects(
      () =>
        service.saveTeamSheet(CLUB, "user-1", {
          fixtureId: "fx-1",
          formation: "7-3-0",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        String(error.message).includes("Unknown formation"),
    );
    assert.equal(db.tables.fixt_matchday_team_sheets.length, 0);
  });

  it("finalizes a complete team sheet and locks the squad", async () => {
    const db = new FakeSqlClient();
    seedCompetitionFixture(db);
    const service = squadService(db, checker());
    const { a, b } = await seedTwoPlayers(service, db);

    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });

    const result = await service.finalizeTeamSheet(CLUB, "approver-1", "fx-1");
    assert.equal(result.squadSize, 2);
    assert.equal(result.approved, 2);
    assert.equal(result.teamSheet.status, "locked");

    const rows = db.tables.fixt_matchday_squads;
    assert.ok(rows.every((r) => r.approval_status === "approved"));
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "fixt.matchday_team_sheet.finalised"),
    );

    // A locked sheet freezes the squad: new selections are rejected.
    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          fixtureId: "fx-1",
          playerId: "33333333-3333-4333-8333-333333333333",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_INVALID_TRANSITION,
    );
    // And already-approved rows can no longer be re-approved.
    await assert.rejects(
      () => service.approve(CLUB, "approver-1", a.id),
      HttpError,
    );
    void b;
  });

  it("rejects finalization when formation slots are unfilled", async () => {
    const db = new FakeSqlClient();
    seedCompetitionFixture(db);
    const service = squadService(db, checker());
    // One starter (GK) plus one substitute - the ST slot is empty.
    await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
      role: "GK",
    });
    await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER_B,
    });

    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });

    await assert.rejects(
      () => service.finalizeTeamSheet(CLUB, "approver-1", "fx-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        String(error.message).includes("incomplete"),
    );
    assert.equal(
      db.tables.fixt_matchday_team_sheets[0]?.status,
      "draft",
    );
  });

  it("rejects finalization below the competition squad minimum", async () => {
    const db = new FakeSqlClient();
    seedCompetitionFixture(db);
    // Raise the minimum above the two seeded players.
    db.tables.comp_competition_rules[0]!.rule_data = { min: 5, max: 30 };
    const service = squadService(db, checker());
    await seedTwoPlayers(service, db);

    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });

    await assert.rejects(
      () => service.finalizeTeamSheet(CLUB, "approver-1", "fx-1"),
      HttpError,
    );
  });

  it("rejects finalization when a player is no longer eligible", async () => {
    const db = new FakeSqlClient();
    seedCompetitionFixture(db);
    const blocked: Record<string, MatchdayEligibility["blockers"]> = {};
    const service = squadService(db, checker(blocked));
    await seedTwoPlayers(service, db);

    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });

    blocked[PLAYER_B] = [
      {
        code: "ACTIVE_SUSPENSION",
        severity: "blocker",
        source: "suspension",
        message: "Serving an active suspension.",
      },
    ];

    await assert.rejects(
      () => service.finalizeTeamSheet(CLUB, "approver-1", "fx-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_PLAYER_INELIGIBLE,
    );
    // Nothing was approved and the sheet stays a draft.
    assert.ok(
      db
        .tables.fixt_matchday_squads.every(
          (r) => r.approval_status === "pending",
        ),
    );
    assert.equal(
      db.tables.fixt_matchday_team_sheets[0]?.status,
      "draft",
    );
  });

  // -------------------------------------- atomic slot assignment --

  it("assigns a squad row to a slot and vacates the previous occupant", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    // Both players can keep goal for this test's GK slot.
    seedPositions(db, { [PLAYER]: "GK", [PLAYER_B]: "GK" });
    const service = squadService(db, checker());
    const a = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });
    const b = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER_B,
    });
    // Pitch slots only accept approved selections.
    await service.approve(CLUB, "approver-1", a.id);
    await service.approve(CLUB, "approver-1", b.id);
    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });

    // Both start as substitutes (no role).
    assert.equal(a.classification, "substitute");

    const first = await service.assignTeamSheetSlot(
      CLUB,
      "user-1",
      "GK",
      { fixtureId: "fx-1", squadRowId: a.id },
    );
    assert.equal(first.assigned?.role, "GK");
    assert.equal(first.assigned?.classification, "starter");

    // Player B takes the same slot: A is displaced to substitute.
    const second = await service.assignTeamSheetSlot(
      CLUB,
      "user-1",
      "GK",
      { fixtureId: "fx-1", squadRowId: b.id },
    );
    assert.equal(second.assigned?.playerId, PLAYER_B);
    const rowA = db.tables.fixt_matchday_squads.find(
      (r) => r.id === a.id,
    );
    assert.equal(rowA?.role, null);
    assert.equal(rowA?.classification, "substitute");
    // Exactly one row holds the slot.
    assert.equal(
      db.tables.fixt_matchday_squads.filter((r) => r.role === "GK")
        .length,
      1,
    );
  });

  it("clears a slot when no player is supplied", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = squadService(db, checker());
    const a = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
      role: "GK",
    });
    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });

    const result = await service.assignTeamSheetSlot(
      CLUB,
      "user-1",
      "GK",
      { fixtureId: "fx-1" },
    );
    assert.equal(result.assigned?.classification, "substitute");
    const row = db.tables.fixt_matchday_squads.find((r) => r.id === a.id);
    assert.equal(row?.role, null);
  });

  it("rejects slot assignment outside the formation or without a sheet", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    const service = squadService(db, checker());
    const a = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });

    // No team sheet yet.
    await assert.rejects(
      () =>
        service.assignTeamSheetSlot(CLUB, "user-1", "GK", {
          fixtureId: "fx-1",
          squadRowId: a.id,
        }),
      HttpError,
    );

    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });

    // 'CB' is not a slot in the two-slot test formation.
    await assert.rejects(
      () =>
        service.assignTeamSheetSlot(CLUB, "user-1", "CB", {
          fixtureId: "fx-1",
          squadRowId: a.id,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        String(error.message).includes("not part of"),
    );
  });

  it("rejects slot assignment on a locked team sheet", async () => {
    const db = new FakeSqlClient();
    seedCompetitionFixture(db);
    const service = squadService(db, checker());
    await seedTwoPlayers(service, db);
    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });
    await service.finalizeTeamSheet(CLUB, "approver-1", "fx-1");

    await assert.rejects(
      () =>
        service.assignTeamSheetSlot(CLUB, "user-1", "GK", {
          fixtureId: "fx-1",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          FIXTURE_ERROR_CODES.MATCHDAY_SQUAD_INVALID_TRANSITION,
    );
  });

  // -------------------------------------- position vs slot -----

  it("rejects assigning a player to a slot their position cannot play", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    seedPositions(db, { [PLAYER]: "ST", [PLAYER_B]: "GK" });
    const service = squadService(db, checker());
    const striker = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });
    const keeper = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER_B,
    });
    await service.approve(CLUB, "approver-1", striker.id);
    await service.approve(CLUB, "approver-1", keeper.id);
    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });

    // A striker cannot keep goal.
    await assert.rejects(
      () =>
        service.assignTeamSheetSlot(CLUB, "user-1", "GK", {
          fixtureId: "fx-1",
          squadRowId: striker.id,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        String(error.message).includes("cannot play"),
    );
    // The goalkeeper fits the same slot.
    const result = await service.assignTeamSheetSlot(
      CLUB,
      "user-1",
      "GK",
      { fixtureId: "fx-1", squadRowId: keeper.id },
    );
    assert.equal(result.assigned?.playerId, PLAYER_B);
  });

  it("rejects finalization when a starter sits in a slot their position cannot play", async () => {
    const db = new FakeSqlClient();
    seedCompetitionFixture(db);
    // Player A is recorded as a striker but holds the GK slot -
    // written before the slot gate existed, so only finalisation
    // can catch it.
    seedPositions(db, { [PLAYER]: "ST", [PLAYER_B]: "ST" });
    const service = squadService(db, checker());
    await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
      role: "GK",
    });
    await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER_B,
      role: "ST",
    });
    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });

    await assert.rejects(
      () => service.finalizeTeamSheet(CLUB, "approver-1", "fx-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        String(error.message).includes("cannot play"),
    );
    assert.equal(
      db.tables.fixt_matchday_team_sheets[0]?.status,
      "draft",
    );
  });

  it("rejects role writes that are not playable formation slots", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    seedPositions(db, { [PLAYER]: "ST", [PLAYER_B]: "GK" });
    const service = squadService(db, checker());
    const striker = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });
    const keeper = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER_B,
    });
    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });

    // 'CB' is not part of the test formation at all.
    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", striker.id, { role: "CB" }),
      (error: unknown) =>
        error instanceof HttpError &&
        String(error.message).includes("not part of"),
    );
    // 'GK' is a real slot but a striker cannot play it.
    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", striker.id, { role: "GK" }),
      (error: unknown) =>
        error instanceof HttpError &&
        String(error.message).includes("cannot play"),
    );
    // The keeper can take the same slot through the role path.
    const updated = await service.update(CLUB, "user-1", keeper.id, {
      role: "GK",
    });
    assert.equal(updated.role, "GK");
    assert.equal(updated.classification, "starter");
  });

  it("rejects assigning a pending (unapproved) player to a slot", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    seedPositions(db, { [PLAYER]: "GK" });
    const service = squadService(db, checker());
    const pending = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
    });
    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });

    await assert.rejects(
      () =>
        service.assignTeamSheetSlot(CLUB, "user-1", "GK", {
          fixtureId: "fx-1",
          squadRowId: pending.id,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        String(error.message).includes("must be approved"),
    );

    // Once approved the same assignment succeeds.
    await service.approve(CLUB, "approver-1", pending.id);
    const result = await service.assignTeamSheetSlot(
      CLUB,
      "user-1",
      "GK",
      { fixtureId: "fx-1", squadRowId: pending.id },
    );
    assert.equal(result.assigned?.playerId, PLAYER);
  });

  it("rejects approving a starter whose position cannot play their slot", async () => {
    const db = new FakeSqlClient();
    seedFixture(db);
    seedPositions(db, { [PLAYER]: "ST" });
    const service = squadService(db, checker());
    // Striker written into the GK slot before the sheet existed.
    const striker = await service.create(CLUB, "user-1", {
      fixtureId: "fx-1",
      playerId: PLAYER,
      role: "GK",
    });
    await service.saveTeamSheet(CLUB, "user-1", {
      fixtureId: "fx-1",
      formation: "test",
    });

    await assert.rejects(
      () => service.approve(CLUB, "approver-1", striker.id),
      (error: unknown) =>
        error instanceof HttpError &&
        String(error.message).includes("cannot play"),
    );
    assert.equal(striker.approvalStatus, "pending");
  });
});
