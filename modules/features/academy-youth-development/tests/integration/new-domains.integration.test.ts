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

import { applySeeds } from "../../database/index.ts";
import { PlayerService } from "../../services/player.service.ts";
import { TeamService } from "../../services/team.service.ts";
import { CoachService } from "../../services/coach.service.ts";
import { TrainingSessionService } from "../../services/training-session.service.ts";
import { AttendanceService } from "../../services/attendance.service.ts";
import { DevelopmentService } from "../../services/development.service.ts";
import { AssessmentService } from "../../services/assessment.service.ts";
import { TrialService } from "../../services/trial.service.ts";
import { RegistrationService } from "../../services/registration.service.ts";
import { ContractService } from "../../services/contract.service.ts";
import { PathwayService } from "../../services/pathway.service.ts";
import { SafeguardingService } from "../../services/safeguarding.service.ts";
import { DocumentService } from "../../services/document.service.ts";
import { AcademyEventService } from "../../services/academy-event.service.ts";
import { ReportService } from "../../services/report.service.ts";
import {
  EducationService,
  ScholarshipService,
  PlacementService,
  FixtureService,
} from "../../services/feature.service.ts";

const ACTOR = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

describe("Academy domains end-to-end (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("academy-domains");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  it("walks a player through every implemented domain", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      // Reference data is RLS-protected; seeds run on the owner
      // connection, exactly like `db/migrate.ts seed`.
      await applySeeds(t.owner, {
        environment: "test",
        clubId: CLUB_A,
      });

      const players = new PlayerService(db);
      const player = await players.create(CLUB_A, ACTOR, {
        firstName: "Smoke",
        lastName: "Test",
        dateOfBirth: "2012-05-01",
        gender: "male",
      });
      const playerId = (player as { id: string }).id;

      // Teams + coaches
      const teams = new TeamService(db);
      const team = await teams.create(CLUB_A, ACTOR, {
        name: "U12 Smoke",
        ageGroup: "U12",
        category: "academy",
        season: "2025-2026",
      });
      const teamId = (team as { id: string }).id;

      const coaches = new CoachService(db);
      const coach = await coaches.create(CLUB_A, ACTOR, {
        firstName: "Smoke",
        lastName: "Coach",
        email: "coach@example.com",
      });
      const coachId = (coach as { id: string }).id;

      await teams.assignPlayer(CLUB_A, ACTOR, teamId, playerId);
      await teams.assignCoach(CLUB_A, ACTOR, teamId, coachId);

      // Training session + attendance
      const sessions = new TrainingSessionService(db);
      const session = await sessions.create(CLUB_A, ACTOR, {
        teamId,
        title: "Smoke session",
        scheduledAt: new Date(Date.now() + 86400e3).toISOString(),
        endsAt: new Date(Date.now() + 90000e3).toISOString(),
        coachIds: [coachId],
        playerIds: [playerId],
      });
      const sessionId = (session as { id: string }).id;

      const attendance = new AttendanceService(db);
      await attendance.record(CLUB_A, ACTOR, {
        sessionId,
        records: [{ playerId, status: "present" }],
      });

      // Development plan
      const dev = new DevelopmentService(db);
      const plan = await dev.createPlan(CLUB_A, ACTOR, {
        playerId,
        title: "Smoke plan",
        periodStart: "2025-01-01",
        periodEnd: "2025-12-31",
      });
      const planId = (plan as { id: string }).id;
      assert.ok(planId);

      // Assessment
      const assess = new AssessmentService(db);
      await assess.create(CLUB_A, ACTOR, {
        playerId,
        category: "technical",
        scores: { passing: 8 },
        assessedAt: "2025-06-01",
      });

      // Trial
      const trials = new TrialService(db);
      const trial = await trials.createApplication(CLUB_A, {
        firstName: "Smoke",
        lastName: "Trial",
        dateOfBirth: "2012-05-01",
        guardianName: "Smoke Guardian",
        guardianEmail: "guardian@example.com",
      });
      assert.ok((trial as { id: string }).id);

      // Registration
      const regs = new RegistrationService(db);
      const reg = await regs.create(CLUB_A, ACTOR, {
        playerId,
        season: "2025-2026",
      });
      assert.ok((reg as { id: string }).id);

      // Contract lifecycle
      const contracts = new ContractService(db);
      const agreement = await contracts.create(CLUB_A, ACTOR, {
        playerId,
        type: "player_contract",
        title: "Smoke contract",
        terms: "Smoke terms",
      });
      const agreementId = agreement.id;
      await contracts.submitForApproval(CLUB_A, ACTOR, agreementId);
      await contracts.approve(CLUB_A, ACTOR, agreementId, {
        decision: "approved",
      });
      await contracts.sendForSignature(CLUB_A, ACTOR, agreementId, {
        signerName: "Smoke Test",
        signerEmail: "smoke@example.com",
      });
      const signed = await contracts.markSigned(
        CLUB_A, ACTOR, agreementId,
      );
      assert.equal(signed.status, "signed");

      // Pathway + transition
      const pathways = new PathwayService(db);
      const pathway = await pathways.create(CLUB_A, ACTOR, {
        name: "Smoke pathway",
      });
      const pathwayId = pathway.id;
      const withStage = await pathways.createStage(
        CLUB_A, ACTOR, pathwayId,
        { name: "Foundation", order: 1 },
      );
      const stageId = withStage.stages[0]!.id;
      const transition = await pathways.requestTransition(
        CLUB_A, ACTOR,
        { playerId, toStageId: stageId, notes: "smoke" },
      );
      await pathways.approveTransition(
        CLUB_A, ACTOR, transition.id, { decision: "approved" },
      );
      const prog = await pathways.getPlayerProgression(
        CLUB_A, playerId,
      );
      assert.equal(prog.pathways.length, 1);

      // Safeguarding
      const safeguarding = new SafeguardingService(db);
      const sgCase = await safeguarding.createReport(
        CLUB_A, ACTOR,
        {
          category: "welfare_concern",
          description: "Smoke report",
          subjectPlayerId: playerId,
        },
      );
      await safeguarding.assignCase(
        CLUB_A, ACTOR, sgCase.id, ACTOR,
      );
      await safeguarding.recordAction(
        CLUB_A, ACTOR, sgCase.id,
        { action: "contacted_player", notes: "smoke" },
      );
      await safeguarding.recordReview(
        CLUB_A, ACTOR, sgCase.id,
        { outcome: "monitor", notes: "smoke" },
      );

      // Documents
      const docs = new DocumentService(db);
      const doc = await docs.registerDocument(
        CLUB_A, ACTOR,
        {
          playerId,
          documentType: "medical",
          title: "Smoke medical",
          expiryDate: "2030-01-01",
        },
      );
      const verified = await docs.verifyDocument(
        CLUB_A, ACTOR, doc.id,
        { decision: "verified" },
      );
      assert.equal(verified.status, "verified");
      const history = await docs.getVerificationHistory(
        CLUB_A, doc.id,
      );
      assert.equal(history.length, 1);

      // Events
      const events = new AcademyEventService(db);
      const event = await events.create(CLUB_A, ACTOR, {
        title: "Smoke event",
        type: "tournament",
        startsAt: new Date(Date.now() + 2 * 86400e3).toISOString(),
      });
      const participant = await events.registerParticipant(
        CLUB_A, ACTOR, event.id, { playerId },
      );
      assert.equal(participant.participantType, "player");
      const guest = await events.registerParticipant(
        CLUB_A, ACTOR, event.id, { name: "Guest Fan" },
      );
      assert.equal(guest.participantType, "guest");

      // Fixtures
      const fixtures = new FixtureService(db);
      const fixture = await fixtures.create(CLUB_A, ACTOR, {
        teamId,
        competition: "Smoke League",
        opponentName: "Rivals",
        scheduledAt: new Date(
          Date.now() + 5 * 86400e3,
        ).toISOString(),
      });
      const played = await fixtures.recordResult(
        CLUB_A, ACTOR, fixture.id,
        { homeScore: 3, awayScore: 1 },
      );
      assert.equal(played.status, "played");

      // Education
      const edu = new EducationService(db);
      const commitment = await edu.create(CLUB_A, ACTOR, {
        playerId,
        institutionName: "Smoke Academy School",
        level: "GCSE",
      });
      await edu.update(CLUB_A, ACTOR, commitment.id, {
        status: "completed",
      });

      // Scholarships
      const scholarships = new ScholarshipService(db);
      const scholarship = await scholarships.create(CLUB_A, ACTOR, {
        playerId,
        name: "Smoke Scholarship",
        amount: 500,
      });
      await scholarships.decide(
        CLUB_A, ACTOR, scholarship.id, "awarded",
      );
      const renewed = await scholarships.renew(
        CLUB_A, ACTOR, scholarship.id,
      );
      assert.equal(renewed.status, "renewed");

      // Placements
      const placements = new PlacementService(db);
      const placement = await placements.create(CLUB_A, ACTOR, {
        playerId,
        placementType: "loan",
        hostOrganization: "Smoke FC",
        startDate: "2025-09-01",
        endDate: "2026-06-30",
      });
      await placements.approve(CLUB_A, ACTOR, placement.id);
      const active = await placements.activate(
        CLUB_A, ACTOR, placement.id,
      );
      assert.equal(active.status, "active");
      const done = await placements.complete(
        CLUB_A, ACTOR, placement.id,
        { outcome: "Good progress" },
      );
      assert.equal(done.status, "completed");

      // Reports
      const reports = new ReportService(db);
      const overview = await reports.generate(CLUB_A, "overview", {});
      assert.ok(overview.data.length > 0);
      const csv = reports.toCsvPayload(overview);
      assert.ok(csv.includes("active_players"));
    });
  });
});
