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
import { AssessmentRepository } from "../../repositories/assessment.repository.ts";
import { AvailabilityRepository } from "../../repositories/availability.repository.ts";
import { ClearanceRepository } from "../../repositories/clearance.repository.ts";
import { InjuryRepository } from "../../repositories/injury.repository.ts";
import { MilestoneRepository } from "../../repositories/milestone.repository.ts";
import { RehabPlanRepository } from "../../repositories/rehab-plan.repository.ts";
import { RehabSessionRepository } from "../../repositories/rehab-session.repository.ts";
import { ReportRepository } from "../../repositories/report.repository.ts";
import { ReturnToTrainingRepository } from "../../repositories/return-to-training.repository.ts";
import { StaffAssignmentRepository } from "../../repositories/staff-assignment.repository.ts";
import { TrainingRestrictionRepository } from "../../repositories/training-restriction.repository.ts";
import { TreatmentPlanRepository } from "../../repositories/treatment-plan.repository.ts";

/**
 * Repository round-trip tests for injury-management-rehabilitation: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("injury-management-rehabilitation repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("injury-management-rehabilitati-repos");
    app = createPgDatabase({
      url: t.appUrl,
      max: 4,
      ssl: false,
      connectionTimeoutMs: 5000,
      statementTimeoutMs: 15_000,
      idleInTransactionTimeoutMs: 15_000,
    });
    await ensureSquadPlayer(
      t,
      CLUB_A,
      "00000000-0000-4000-8000-5e039910d669",
    );
  });

  after(async () => {
    await app.close();
    await t.drop();
  });

  it("AssessmentRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AssessmentRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      injuryId: '00000000-0000-4000-8000-dbbf43f51949',
      scheduledAt: "2025-06-01",
      clinicianId: '00000000-0000-4000-8000-df67d8bd1a93',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("AvailabilityRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AvailabilityRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      availabilityStatus: "smoke",
      effectiveFrom: "2025-06-01",
      expectedReturnOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ClearanceRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ClearanceRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      injuryId: '00000000-0000-4000-8000-dbbf43f51949',
      playerId: '00000000-0000-4000-8000-5e039910d669',
      clearedOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("InjuryRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new InjuryRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      occurredOn: "2025-06-01",
      location: "smoke",
      classificationRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MilestoneRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MilestoneRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      injuryId: '00000000-0000-4000-8000-dbbf43f51949',
      title: "smoke",
      targetOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RehabPlanRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RehabPlanRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      injuryId: '00000000-0000-4000-8000-dbbf43f51949',
      title: "smoke",
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RehabSessionRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RehabSessionRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      rehabPlanId: '00000000-0000-4000-8000-d0bb6fe28029',
      scheduledAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ReportRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ReportRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      periodStart: "2025-06-01",
      periodEnd: "2025-06-01",
      parameters: {},
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ReturnToTrainingRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ReturnToTrainingRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      injuryId: '00000000-0000-4000-8000-dbbf43f51949',
      stage: "smoke",
      plannedOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("StaffAssignmentRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new StaffAssignmentRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      injuryId: '00000000-0000-4000-8000-dbbf43f51949',
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      responsibility: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TrainingRestrictionRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TrainingRestrictionRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      injuryId: '00000000-0000-4000-8000-dbbf43f51949',
      permittedActivity: "smoke",
      effectiveFrom: "2025-06-01",
      effectiveTo: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TreatmentPlanRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TreatmentPlanRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      injuryId: '00000000-0000-4000-8000-dbbf43f51949',
      planRef: "smoke",
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
