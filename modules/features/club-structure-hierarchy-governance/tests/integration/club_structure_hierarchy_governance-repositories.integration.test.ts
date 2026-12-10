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
import { BoardReportsRepository } from "../../repositories/board-reports.repository.ts";
import { DecisionRightsRepository } from "../../repositories/decision-rights.repository.ts";
import { DelegationsRepository } from "../../repositories/delegations.repository.ts";
import { GovernanceCalendarRepository } from "../../repositories/governance-calendar.repository.ts";
import { OrgChangesRepository } from "../../repositories/org-changes.repository.ts";
import { OrganisationUnitsRepository } from "../../repositories/organisation-units.repository.ts";
import { PoliciesRepository } from "../../repositories/policies.repository.ts";
import { RaciAssignmentsRepository } from "../../repositories/raci-assignments.repository.ts";
import { RoleAssignmentsRepository } from "../../repositories/role-assignments.repository.ts";
import { RolesRepository } from "../../repositories/roles.repository.ts";

/**
 * Repository round-trip tests for club-structure-hierarchy-governance: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("club-structure-hierarchy-governance repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("club-structure-hierarchy-gover-repos");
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

  it("BoardReportsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new BoardReportsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      periodStart: "2025-06-01",
      periodEnd: "2025-06-01",
      contentRef: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DecisionRightsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DecisionRightsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      decisionType: "smoke",
      roleId: '00000000-0000-4000-8000-9c9df3cbec73',
      approvalLevel: 1,
      limitAmount: 1,
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DelegationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DelegationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      delegatorId: '00000000-0000-4000-8000-3c407d61a779',
      delegateId: '00000000-0000-4000-8000-c2c9481518f7',
      scope: "smoke",
      startsOn: "2025-06-01",
      endsOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("GovernanceCalendarRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new GovernanceCalendarRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      dueOn: "2025-06-01",
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("OrgChangesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new OrgChangesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      changeType: "smoke",
      description: "smoke",
      effectiveOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("OrganisationUnitsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new OrganisationUnitsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      unitType: "smoke",
      parentId: '00000000-0000-4000-8000-bfa030fe63ba',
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
      version: "smoke",
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      reviewOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RaciAssignmentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RaciAssignmentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      subject: "smoke",
      roleId: '00000000-0000-4000-8000-9c9df3cbec73',
      raciType: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RoleAssignmentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RoleAssignmentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      roleId: '00000000-0000-4000-8000-9c9df3cbec73',
      personId: '00000000-0000-4000-8000-15c658d3609c',
      startsOn: "2025-06-01",
      endsOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RolesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RolesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      unitId: '00000000-0000-4000-8000-3ae0f2bcebc7',
      responsibilities: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
