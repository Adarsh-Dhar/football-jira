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
  hasTestDatabase,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";
import {
  permissionsForRoles,
} from "../../../../shared/permissions/index.ts";
import { TargetsService } from "../../services/targets.service.ts";
import { ScoutingAssignmentsService } from "../../services/scouting-assignments.service.ts";
import { ScoutingReportsService } from "../../services/scouting-reports.service.ts";
import { ShortlistsService } from "../../services/shortlists.service.ts";
import { ScoutIntelligenceService } from "../../services/scout-intelligence.service.ts";
import type { ScoutingCaller } from "../../services/scouting-assignments.service.ts";

/**
 * The full scouting workflow against real Postgres, end to end:
 * head scout creates a player and two scout assignments, each
 * scout starts their assignment, saves and submits a structured
 * report (which auto-completes the assignment), the head scout
 * shortlists the player, and both the shortlist compare and the
 * Scout Intelligence comparison surface the two scouts' disagreeing
 * reports. The recruitment director sees the full evidence through
 * the approvals.approve reviewer grant while a plain scout only
 * sees their own.
 */
describe("scouting workflow: player -> assignment -> report -> shortlist -> compare (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const HEAD_SCOUT_USER = "ffffffff-0000-4000-8000-0000000000d1";
  const SCOUT_A_USER = "ffffffff-0000-4000-8000-0000000000a1";
  const SCOUT_B_USER = "ffffffff-0000-4000-8000-0000000000b1";
  const DIRECTOR_USER = "ffffffff-0000-4000-8000-0000000000e1";
  const STAFF_A = "55555555-0000-4000-8000-0000000000a1";
  const STAFF_B = "55555555-0000-4000-8000-0000000000b1";
  const ACTOR = "ffffffff-0000-4000-8000-000000000001";

  const headScout: ScoutingCaller = {
    userId: HEAD_SCOUT_USER,
    permissions: permissionsForRoles(["head_scout"]),
  };
  const scoutA: ScoutingCaller = {
    userId: SCOUT_A_USER,
    permissions: permissionsForRoles(["scout"]),
  };
  const scoutB: ScoutingCaller = {
    userId: SCOUT_B_USER,
    permissions: permissionsForRoles(["scout"]),
  };
  const director: ScoutingCaller = {
    userId: DIRECTOR_USER,
    permissions: permissionsForRoles(["recruitment_director"]),
  };

  let playerId = "";
  let otherPlayerId = "";
  let shortlistId = "";
  let assignmentA = "";
  let assignmentB = "";

  before(async () => {
    t = await createTestDatabase("scouting-workflow");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });

    await t.owner.query(
      `INSERT INTO hr_staff (id, club_id, full_name, job_title) VALUES
         ($1, $3, 'Scout Alpha', 'Scout'),
         ($2, $3, 'Scout Beta', 'Scout')`,
      [STAFF_A, STAFF_B, CLUB_A],
    );
    await t.owner.query(
      `INSERT INTO recruit_scout_accounts (club_id, staff_id, user_id) VALUES
         ($1, $2, $3),
         ($1, $4, $5)`,
      [CLUB_A, STAFF_A, SCOUT_A_USER, STAFF_B, SCOUT_B_USER],
    );
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  function withClub<T>(
    fn: (services: {
      targets: TargetsService;
      assignments: ScoutingAssignmentsService;
      reports: ScoutingReportsService;
      shortlists: ShortlistsService;
      intelligence: ScoutIntelligenceService;
    }) => Promise<T>,
  ) {
    return runWithClubContext(CLUB_A, async () => {
      const db = await app.factory();
      return fn({
        targets: new TargetsService(db),
        assignments: new ScoutingAssignmentsService(db),
        reports: new ScoutingReportsService(db),
        shortlists: new ShortlistsService(db),
        intelligence: new ScoutIntelligenceService(db),
      });
    });
  }

  it("walks a player from creation to a compared recommendation", async () => {
    // 1. Head scout creates the player and one assignment per scout.
    await withClub(async ({ targets, assignments }) => {
      playerId = (
        await targets.create(CLUB_A, HEAD_SCOUT_USER, {
          title: "Creative midfielder",
          position: "CM",
          currentClub: "Rival FC",
        })
      ).id;
      otherPlayerId = (
        await targets.create(CLUB_A, HEAD_SCOUT_USER, {
          title: "Defensive midfielder",
          position: "DM",
        })
      ).id;

      assignmentA = (
        await assignments.create(CLUB_A, HEAD_SCOUT_USER, {
          title: "Evaluate Creative midfielder vs Rival FC",
          scoutId: STAFF_A,
          targetId: playerId,
        })
      ).id;
      assignmentB = (
        await assignments.create(CLUB_A, HEAD_SCOUT_USER, {
          title: "Second look at Creative midfielder",
          scoutId: STAFF_B,
          targetId: playerId,
        })
      ).id;
    });

    // 2. Each scout starts their own assignment; a scout cannot
    //    start the colleague's.
    await withClub(async ({ assignments, reports }) => {
      await assignments.start(CLUB_A, SCOUT_A_USER, assignmentA, undefined, scoutA);
      await assignments.start(CLUB_A, SCOUT_B_USER, assignmentB, undefined, scoutB);
      await assert.rejects(
        assignments.start(CLUB_A, SCOUT_A_USER, assignmentB, undefined, scoutA),
        /assigned scout/i,
      );

      // 3. Scout A saves a draft, then submits it. Submission must
      //    carry the required evaluation fields.
      const draft = await reports.create(
        CLUB_A,
        SCOUT_A_USER,
        {
          title: "CM evaluation - first view",
          targetId: playerId,
          assignmentId: assignmentA,
          summary: "Composed on the ball, needs quicker release.",
          strengths: "Vision, close control",
          weaknesses: "Tackling timing",
          recommendation: "recommend",
          confidence: "high",
          passing: 8,
          potential: 7,
        },
        undefined,
        scoutA,
      );
      assert.equal(draft.status, "draft");

      const submittedA = await reports.submit(
        CLUB_A,
        SCOUT_A_USER,
        draft.id,
        undefined,
        scoutA,
      );
      assert.equal(submittedA.status, "submitted");

      // The linked assignment completed inside the submit
      // transaction.
      const closed = await assignments.get(CLUB_A, assignmentA, scoutA);
      assert.equal(closed.status, "completed");

      // Scout B disagrees - the conflict the comparison must surface.
      const draftB = await reports.create(
        CLUB_A,
        SCOUT_B_USER,
        {
          title: "CM evaluation - second view",
          targetId: playerId,
          assignmentId: assignmentB,
          summary: "Athletic but raw; hesitant in the final third.",
          strengths: "Engine, aerial presence",
          weaknesses: "End product, decision speed",
          recommendation: "monitor",
          confidence: "medium",
          passing: 5,
          physical: 8,
          potential: 6,
        },
        undefined,
        scoutB,
      );
      await reports.submit(CLUB_A, SCOUT_B_USER, draftB.id, undefined, scoutB);
      const closedB = await assignments.get(CLUB_A, assignmentB, scoutB);
      assert.equal(closedB.status, "completed");
    });

    // 4. Head scout shortlists the player and a comparison target.
    await withClub(async ({ shortlists }) => {
      shortlistId = (
        await shortlists.create(CLUB_A, HEAD_SCOUT_USER, {
          title: "Summer shortlist",
          position: "CM",
        })
      ).id;
      await shortlists.addTarget(CLUB_A, HEAD_SCOUT_USER, shortlistId, {
        targetId: playerId,
      });
      await shortlists.addTarget(CLUB_A, HEAD_SCOUT_USER, shortlistId, {
        targetId: otherPlayerId,
      });
    });

    // 5. Shortlist compare (reviewer view) sees both scouts' reports
    //    and flags the disagreement.
    await withClub(async ({ shortlists, intelligence }) => {
      const { data } = await shortlists.compare(
        CLUB_A,
        shortlistId,
        [playerId, otherPlayerId],
        headScout,
      );
      const player = data.players.find((p) => p.targetId === playerId)!;
      assert.equal(player.reportCount, 2);
      assert.equal(player.conflict, true);
      assert.ok(
        player.reports.some((r) => r.authorName === "Scout Alpha") &&
          player.reports.some((r) => r.authorName === "Scout Beta"),
      );

      // The recruitment director reviews the same full evidence
      // through the approvals.approve reviewer grant.
      const directorView = await intelligence.comparePlayers(
        CLUB_A,
        [playerId, otherPlayerId],
        director,
      );
      assert.equal(directorView.allScoutsIncluded, true);
      const directorPlayer = directorView.players.find(
        (p) => p.targetId === playerId,
      )!;
      assert.equal(directorPlayer.reportCount, 2);
      assert.equal(directorPlayer.conflict, true);

      // A plain scout only sees their own submitted report.
      const scoutView = await intelligence.comparePlayers(
        CLUB_A,
        [playerId, otherPlayerId],
        scoutA,
      );
      assert.equal(scoutView.allScoutsIncluded, false);
      const scoutPlayer = scoutView.players.find(
        (p) => p.targetId === playerId,
      )!;
      assert.equal(scoutPlayer.reportCount, 1);
      assert.equal(scoutPlayer.reports[0]!.scoutName, "Scout Alpha");

      // getScoutingReports for the player returns submitted reports
      // only, author-scoped for the scout.
      const scoutReports = await intelligence.getScoutingReports(
        CLUB_A,
        playerId,
        scoutA,
      );
      assert.equal(scoutReports.data.length, 1);
      assert.equal(scoutReports.data[0]!.recommendation, "recommend");

      const headReports = await intelligence.getScoutingReports(
        CLUB_A,
        playerId,
        headScout,
      );
      assert.equal(headReports.data.length, 2);
    });
  });
});
