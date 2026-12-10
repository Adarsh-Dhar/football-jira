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
import { AppealsRepository } from "../../repositories/appeals.repository.ts";
import { CategoriesRepository } from "../../repositories/categories.repository.ts";
import { ExemptionsRepository } from "../../repositories/exemptions.repository.ts";
import { FineFundEntriesRepository } from "../../repositories/fine-fund-entries.repository.ts";
import { IncidentsRepository } from "../../repositories/incidents.repository.ts";
import { PoliciesRepository } from "../../repositories/policies.repository.ts";
import { ReportsRepository } from "../../repositories/reports.repository.ts";
import { SanctionNotificationsRepository } from "../../repositories/sanction-notifications.repository.ts";
import { SanctionsRepository } from "../../repositories/sanctions.repository.ts";

/**
 * Repository round-trip tests for player-discipline-fines-behaviour-management: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("player-discipline-fines-behaviour-management repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("player-discipline-fines-behavi-repos");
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

  it("AppealsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new AppealsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      sanctionId: '00000000-0000-4000-8000-ead52f40c1fa',
      grounds: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("CategoriesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CategoriesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      categoryGroup: "smoke",
      policyId: '00000000-0000-4000-8000-5853e1a492c2',
      defaultAmount: 1,
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ExemptionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ExemptionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      sanctionId: '00000000-0000-4000-8000-ead52f40c1fa',
      reason: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("FineFundEntriesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new FineFundEntriesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      entryType: "smoke",
      amount: 1,
      purpose: "smoke",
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
      playerId: '00000000-0000-4000-8000-5e039910d669',
      categoryId: '00000000-0000-4000-8000-88be62ccbc28',
      occurredOn: "2025-06-01",
      description: "smoke",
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
      effectiveFrom: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ReportsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ReportsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      periodStart: "2025-06-01",
      periodEnd: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SanctionNotificationsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SanctionNotificationsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      sanctionId: '00000000-0000-4000-8000-ead52f40c1fa',
      sentAt: "2025-06-01",
      channel: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SanctionsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SanctionsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      incidentId: '00000000-0000-4000-8000-281fe83c4da6',
      sanctionType: "smoke",
      proposedAmount: 1,
      currency: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
