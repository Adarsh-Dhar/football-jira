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
import { AccessPassesRepository } from "../../repositories/access-passes.repository.ts";
import { IncidentsRepository } from "../../repositories/incidents.repository.ts";
import { InspectionsRepository } from "../../repositories/inspections.repository.ts";
import { ProceduresRepository } from "../../repositories/procedures.repository.ts";
import { RisksRepository } from "../../repositories/risks.repository.ts";
import { SecurityPlansRepository } from "../../repositories/security-plans.repository.ts";
import { VisitorsRepository } from "../../repositories/visitors.repository.ts";

/**
 * Repository round-trip tests for security-safety-risk-management: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("security-safety-risk-management repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("security-safety-risk-managemen-repos");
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

  it("AccessPassesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AccessPassesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      holderId: '00000000-0000-4000-8000-0c57358fb427',
      area: "smoke",
      validFromAt: "2025-06-01",
      validToAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("IncidentsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new IncidentsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      severity: "smoke",
      location: "smoke",
      occurredAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("InspectionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new InspectionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      facilityId: '00000000-0000-4000-8000-f3e6b521b63c',
      dueOn: "2025-06-01",
      findings: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ProceduresRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ProceduresRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      procedureType: "smoke",
      documentKey: "smoke",
      reviewOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("RisksRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new RisksRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      likelihood: "smoke",
      impact: "smoke",
      mitigation: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SecurityPlansRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SecurityPlansRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      planType: "smoke",
      documentKey: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("VisitorsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new VisitorsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      hostId: '00000000-0000-4000-8000-b0287af91905',
      visitAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
