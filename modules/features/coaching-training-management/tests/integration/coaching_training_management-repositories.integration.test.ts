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
import { AttendanceRepository } from "../../repositories/attendance.repository.ts";
import { CoachAssignmentRepository } from "../../repositories/coach-assignment.repository.ts";
import { DevelopmentObjectiveRepository } from "../../repositories/development-objective.repository.ts";
import { DrillRepository } from "../../repositories/drill.repository.ts";
import { SessionPlanRepository } from "../../repositories/session-plan.repository.ts";
import { SessionRepository } from "../../repositories/session.repository.ts";
import { TrainingGroupRepository } from "../../repositories/training-group.repository.ts";
import { TrainingProgrammeRepository } from "../../repositories/training-programme.repository.ts";

/**
 * Repository round-trip tests for coaching-training-management: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("coaching-training-management repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("coaching-training-management-repos");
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

  it("AttendanceRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AttendanceRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      sessionId: '00000000-0000-4000-8000-d06f6e6e9128',
      playerId: '00000000-0000-4000-8000-5e039910d669',
      note: "smoke",
      status: "expected",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("CoachAssignmentRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CoachAssignmentRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      sessionId: '00000000-0000-4000-8000-d06f6e6e9128',
      coachId: '00000000-0000-4000-8000-ca2def691ba8',
      role: "smoke",
      status: "assigned",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DevelopmentObjectiveRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DevelopmentObjectiveRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      objective: "smoke",
      reviewOn: "2025-06-01",
      status: "active",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DrillRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DrillRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      category: "smoke",
      description: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SessionPlanRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SessionPlanRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      sessionId: '00000000-0000-4000-8000-d06f6e6e9128',
      objectives: "smoke",
      drills: {},
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SessionRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SessionRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      sessionDate: "2025-06-01",
      startTime: "10:00:00",
      location: "smoke",
      focus: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TrainingGroupRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TrainingGroupRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      coachId: '00000000-0000-4000-8000-ca2def691ba8',
      description: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TrainingProgrammeRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TrainingProgrammeRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      startOn: "2025-06-01",
      endOn: "2025-06-01",
      matchweekRef: "smoke",
      status: "draft",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
