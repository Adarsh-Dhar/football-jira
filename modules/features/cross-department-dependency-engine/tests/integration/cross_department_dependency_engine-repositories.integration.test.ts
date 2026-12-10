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
import { DependencyRuleRepository } from "../../repositories/dependency-rule.repository.ts";
import { DependencyRepository } from "../../repositories/dependency.repository.ts";
import { EventTypeRepository } from "../../repositories/event-type.repository.ts";
import { OccurrenceRepository } from "../../repositories/occurrence.repository.ts";

/**
 * Repository round-trip tests for cross-department-dependency-engine: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("cross-department-dependency-engine repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("cross-department-dependency-en-repos");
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

  it("DependencyRuleRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DependencyRuleRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      eventTypeId: '00000000-0000-4000-8000-803e96ab2d19',
      departmentId: '00000000-0000-4000-8000-c6fc1b3e64c8',
      taskTemplate: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DependencyRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DependencyRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      fromTaskId: '00000000-0000-4000-8000-27d37553a25e',
      toTaskId: '00000000-0000-4000-8000-18f53aa983e6',
      departmentId: '00000000-0000-4000-8000-c6fc1b3e64c8',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("EventTypeRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new EventTypeRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      eventKey: "smoke",
      sourceModule: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("OccurrenceRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new OccurrenceRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      eventTypeId: '00000000-0000-4000-8000-803e96ab2d19',
      subjectId: '00000000-0000-4000-8000-f6c1c1b7adf5',
      occurredAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
