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
import { AcknowledgementsRepository } from "../../repositories/acknowledgements.repository.ts";
import { AuditActionsRepository } from "../../repositories/audit-actions.repository.ts";
import { AuditsRepository } from "../../repositories/audits.repository.ts";
import { DeclarationsRepository } from "../../repositories/declarations.repository.ts";
import { GiftsHospitalityRepository } from "../../repositories/gifts-hospitality.repository.ts";
import { IntegrityReportsRepository } from "../../repositories/integrity-reports.repository.ts";
import { InvestigationsRepository } from "../../repositories/investigations.repository.ts";
import { PoliciesRepository } from "../../repositories/policies.repository.ts";
import { SafeguardingCasesRepository } from "../../repositories/safeguarding-cases.repository.ts";
import { TrainingCompletionsRepository } from "../../repositories/training-completions.repository.ts";
import { TrainingCoursesRepository } from "../../repositories/training-courses.repository.ts";
import { WhistleblowingReportsRepository } from "../../repositories/whistleblowing-reports.repository.ts";

/**
 * Repository round-trip tests for club-ethics-conduct-compliance: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("club-ethics-conduct-compliance repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("club-ethics-conduct-compliance-repos");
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

  it("AcknowledgementsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AcknowledgementsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      policyId: '00000000-0000-4000-8000-5853e1a492c2',
      personId: '00000000-0000-4000-8000-15c658d3609c',
      acknowledgedAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("AuditActionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AuditActionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      auditId: '00000000-0000-4000-8000-e820648f49d6',
      title: "smoke",
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("AuditsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AuditsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      scope: "smoke",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DeclarationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DeclarationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      declarantId: '00000000-0000-4000-8000-e1e20c2fdd50',
      declarationType: "smoke",
      description: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("GiftsHospitalityRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new GiftsHospitalityRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      giver: "smoke",
      recipientId: '00000000-0000-4000-8000-f971c32bc4e7',
      valueEstimate: 1,
      description: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("IntegrityReportsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new IntegrityReportsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      integrityType: "smoke",
      summary: "smoke",
      reportedOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("InvestigationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new InvestigationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      caseRef: "smoke",
      leadId: '00000000-0000-4000-8000-ed1d6eaa4e12',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("PoliciesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new PoliciesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      policyType: "smoke",
      version: "smoke",
      effectiveFrom: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SafeguardingCasesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SafeguardingCasesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      caseRef: "smoke",
      summary: "smoke",
      reportedOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TrainingCompletionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TrainingCompletionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      courseId: '00000000-0000-4000-8000-a3ed72789401',
      personId: '00000000-0000-4000-8000-15c658d3609c',
      completedOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("TrainingCoursesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new TrainingCoursesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      audience: "smoke",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("WhistleblowingReportsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new WhistleblowingReportsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      category: "smoke",
      summary: "smoke",
      receivedAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
