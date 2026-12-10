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
import { CrossDepartmentRequestRepository } from "../../repositories/cross-department-request.repository.ts";
import { DepartmentRepository } from "../../repositories/department.repository.ts";
import { MemberRepository } from "../../repositories/member.repository.ts";
import { ObjectiveRepository } from "../../repositories/objective.repository.ts";
import { ResponsibilityRepository } from "../../repositories/responsibility.repository.ts";

/**
 * Repository round-trip tests for department-management: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("department-management repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("department-management-repos");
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

  it("CrossDepartmentRequestRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CrossDepartmentRequestRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fromDepartmentId: '00000000-0000-4000-8000-a83d32e9613a',
      toDepartmentId: '00000000-0000-4000-8000-b1d02c5fb6f8',
      title: "smoke",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DepartmentRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DepartmentRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      code: "smoke",
      headId: '00000000-0000-4000-8000-e7bd59fdb960',
      parentId: '00000000-0000-4000-8000-bfa030fe63ba',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MemberRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MemberRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      departmentId: '00000000-0000-4000-8000-c6fc1b3e64c8',
      personId: '00000000-0000-4000-8000-15c658d3609c',
      roleTitle: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ObjectiveRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ObjectiveRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      departmentId: '00000000-0000-4000-8000-c6fc1b3e64c8',
      title: "smoke",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ResponsibilityRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ResponsibilityRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      departmentId: '00000000-0000-4000-8000-c6fc1b3e64c8',
      title: "smoke",
      description: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
