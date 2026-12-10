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
import { AgentCommunicationsRepository } from "../../repositories/agent-communications.repository.ts";
import { ConcernsRequestsRepository } from "../../repositories/concerns-requests.repository.ts";
import { ContractDiscussionsRepository } from "../../repositories/contract-discussions.repository.ts";
import { DevelopmentObjectivesRepository } from "../../repositories/development-objectives.repository.ts";
import { ExitInterviewsRepository } from "../../repositories/exit-interviews.repository.ts";
import { FeedbackSessionsRepository } from "../../repositories/feedback-sessions.repository.ts";
import { GrievancesRepository } from "../../repositories/grievances.repository.ts";
import { LeadershipGroupRepository } from "../../repositories/leadership-group.repository.ts";
import { MeetingsRepository } from "../../repositories/meetings.repository.ts";
import { MentoringRepository } from "../../repositories/mentoring.repository.ts";
import { RecognitionsRepository } from "../../repositories/recognitions.repository.ts";
import { SurveyResponsesRepository } from "../../repositories/survey-responses.repository.ts";
import { SurveysRepository } from "../../repositories/surveys.repository.ts";

/**
 * Repository round-trip tests for player-relations-management: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("player-relations-management repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("player-relations-management-repos");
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

  it("AgentCommunicationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AgentCommunicationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      agentRef: "smoke",
      summary: "smoke",
      occurredOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ConcernsRequestsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ConcernsRequestsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      summary: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ContractDiscussionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ContractDiscussionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      scheduledAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DevelopmentObjectivesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DevelopmentObjectivesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      objective: "smoke",
      reviewOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ExitInterviewsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ExitInterviewsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      conductedOn: "2025-06-01",
      summaryRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("FeedbackSessionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new FeedbackSessionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      heldOn: "2025-06-01",
      summaryRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("GrievancesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new GrievancesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      summary: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("LeadershipGroupRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new LeadershipGroupRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      leadershipRole: "smoke",
      fromOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MeetingsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MeetingsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      meetingType: "smoke",
      scheduledAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MentoringRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MentoringRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      mentorId: '00000000-0000-4000-8000-595538818a9e',
      menteeId: '00000000-0000-4000-8000-70f7da78d859',
      startsOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RecognitionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RecognitionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      title: "smoke",
      awardedOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SurveyResponsesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SurveyResponsesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      surveyId: '00000000-0000-4000-8000-71caa4cec551',
      responses: {},
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SurveysRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SurveysRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      opensOn: "2025-06-01",
      closesOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
