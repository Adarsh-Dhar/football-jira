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
import { ContractsRepository } from "../../repositories/contracts.repository.ts";
import { DepartmentTransfersRepository } from "../../repositories/department-transfers.repository.ts";
import { DisciplinaryCasesRepository } from "../../repositories/disciplinary-cases.repository.ts";
import { DocumentsRepository } from "../../repositories/documents.repository.ts";
import { FeedbackRepository } from "../../repositories/feedback.repository.ts";
import { GrievancesRepository } from "../../repositories/grievances.repository.ts";
import { LeaveRequestsRepository } from "../../repositories/leave-requests.repository.ts";
import { OffboardingTasksRepository } from "../../repositories/offboarding-tasks.repository.ts";
import { OnboardingTasksRepository } from "../../repositories/onboarding-tasks.repository.ts";
import { PerformanceReviewsRepository } from "../../repositories/performance-reviews.repository.ts";
import { ShiftsRepository } from "../../repositories/shifts.repository.ts";
import { StaffRepository } from "../../repositories/staff.repository.ts";
import { TrainingRecordsRepository } from "../../repositories/training-records.repository.ts";

/**
 * Repository round-trip tests for staff-management-human-resources: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("staff-management-human-resources repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("staff-management-human-resourc-repos");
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

  it("ContractsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ContractsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      contractType: "smoke",
      startsOn: "2025-06-01",
      endsOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DepartmentTransfersRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DepartmentTransfersRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      fromDepartmentId: '00000000-0000-4000-8000-a83d32e9613a',
      toDepartmentId: '00000000-0000-4000-8000-b1d02c5fb6f8',
      effectiveOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DisciplinaryCasesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DisciplinaryCasesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      summary: "smoke",
      openedOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DocumentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DocumentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      docType: "smoke",
      fileRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("FeedbackRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new FeedbackRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      summary: "smoke",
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
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      summary: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("LeaveRequestsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new LeaveRequestsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      startsOn: "2025-06-01",
      endsOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("OffboardingTasksRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new OffboardingTasksRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      title: "smoke",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("OnboardingTasksRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new OnboardingTasksRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      title: "smoke",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("PerformanceReviewsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new PerformanceReviewsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      reviewOn: "2025-06-01",
      summaryRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ShiftsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ShiftsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      shiftDate: "2025-06-01",
      startTime: "10:00:00",
      endTime: "10:00:00",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("StaffRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new StaffRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fullName: "smoke",
      jobTitle: "smoke",
      departmentId: '00000000-0000-4000-8000-c6fc1b3e64c8',
      startOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TrainingRecordsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TrainingRecordsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      staffId: '00000000-0000-4000-8000-b803f1a6973a',
      course: "smoke",
      completedOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
