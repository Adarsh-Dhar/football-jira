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
import { ActionPlanRepository } from "../../repositories/action-plan.repository.ts";
import { AffectedModuleRepository } from "../../repositories/affected-module.repository.ts";
import { AssessmentRepository } from "../../repositories/assessment.repository.ts";
import { ChangeEventRepository } from "../../repositories/change-event.repository.ts";
import { RuleRepository } from "../../repositories/rule.repository.ts";
import { WorkflowRunRepository } from "../../repositories/workflow-run.repository.ts";
import { WorkflowTemplateRepository } from "../../repositories/workflow-template.repository.ts";

/**
 * Repository round-trip tests for change-impact-engine: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("change-impact-engine repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("change-impact-engine-repos");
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

  it("ActionPlanRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ActionPlanRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      assessmentId: '00000000-0000-4000-8000-878ce46d1189',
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

  it("AffectedModuleRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AffectedModuleRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      assessmentId: '00000000-0000-4000-8000-878ce46d1189',
      moduleKey: "smoke",
      impactDescription: "smoke",
      requiredAction: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("AssessmentRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AssessmentRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      changeEventId: '00000000-0000-4000-8000-2aff8808eca0',
      summary: "smoke",
      severity: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ChangeEventRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ChangeEventRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      sourceModule: "smoke",
      sourceRef: "smoke",
      changeType: "smoke",
      occurredAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RuleRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RuleRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      triggerEvent: "smoke",
      condition: {},
      actions: {},
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("WorkflowRunRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new WorkflowRunRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      templateId: '00000000-0000-4000-8000-3200a31fc05d',
      subjectRef: "smoke",
      startedAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("WorkflowTemplateRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new WorkflowTemplateRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      triggerEvent: "smoke",
      steps: [],
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
