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
import { ApprovalsRepository } from "../../repositories/approvals.repository.ts";
import { CalendarEntriesRepository } from "../../repositories/calendar-entries.repository.ts";
import { CampaignsRepository } from "../../repositories/campaigns.repository.ts";
import { ContentItemsRepository } from "../../repositories/content-items.repository.ts";
import { CrisisCasesRepository } from "../../repositories/crisis-cases.repository.ts";
import { InterviewsRepository } from "../../repositories/interviews.repository.ts";
import { PerformanceReportsRepository } from "../../repositories/performance-reports.repository.ts";
import { ProductionRequestsRepository } from "../../repositories/production-requests.repository.ts";

/**
 * Repository round-trip tests for media-marketing-club-communications: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("media-marketing-club-communications repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("media-marketing-club-communica-repos");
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

  it("ApprovalsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ApprovalsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      contentId: '00000000-0000-4000-8000-92bb5270e543',
      approverId: '00000000-0000-4000-8000-d2461d4d62a7',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("CalendarEntriesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CalendarEntriesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      contentId: '00000000-0000-4000-8000-92bb5270e543',
      startsAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("CampaignsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CampaignsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      sponsorId: '00000000-0000-4000-8000-7b0f623dbebb',
      startsOn: "2025-06-01",
      endsOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ContentItemsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ContentItemsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      contentType: "smoke",
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      body: "smoke",
      publishAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("CrisisCasesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CrisisCasesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      severity: "smoke",
      plan: "smoke",
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("InterviewsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new InterviewsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      playerId: '00000000-0000-4000-8000-5e039910d669',
      outlet: "smoke",
      startsAt: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("PerformanceReportsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new PerformanceReportsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      period: "smoke",
      storageKey: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ProductionRequestsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ProductionRequestsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      requestType: "smoke",
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
