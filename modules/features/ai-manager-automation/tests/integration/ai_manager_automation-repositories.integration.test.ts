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
import { AutomationRulesRepository } from "../../repositories/automation-rules.repository.ts";
import { ProposedActionsRepository } from "../../repositories/proposed-actions.repository.ts";
import { WorkflowRunsRepository } from "../../repositories/workflow-runs.repository.ts";

/**
 * Repository round-trip tests for ai-manager-automation: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("ai-manager-automation repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("ai-manager-automation-repos");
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

  it("AutomationRulesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AutomationRulesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      triggerEvent: "smoke",
      definition: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ProposedActionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ProposedActionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      runId: '00000000-0000-4000-8000-45f9669b01c1',
      actionType: "smoke",
      decidedById: '00000000-0000-4000-8000-99be703e1734',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("WorkflowRunsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new WorkflowRunsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      ruleId: '00000000-0000-4000-8000-d518fb001991',
      subjectId: '00000000-0000-4000-8000-f6c1c1b7adf5',
      startedAt: "2025-06-01",
      finishedAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
