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
import { BudgetPlansRepository } from "../../repositories/budget-plans.repository.ts";
import { CalendarEntriesRepository } from "../../repositories/calendar-entries.repository.ts";
import { InitiativesRepository } from "../../repositories/initiatives.repository.ts";
import { ObjectivesRepository } from "../../repositories/objectives.repository.ts";
import { ReviewsRepository } from "../../repositories/reviews.repository.ts";
import { SeasonsRepository } from "../../repositories/seasons.repository.ts";
import { SquadPlansRepository } from "../../repositories/squad-plans.repository.ts";

/**
 * Repository round-trip tests for season-planning-long-term-strategy: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("season-planning-long-term-strategy repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("season-planning-long-term-stra-repos");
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

  it("BudgetPlansRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new BudgetPlansRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      seasonId: '00000000-0000-4000-8000-d92bcdd71be8',
      departmentId: '00000000-0000-4000-8000-c6fc1b3e64c8',
      amount: 1,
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
      seasonId: '00000000-0000-4000-8000-d92bcdd71be8',
      entryType: "smoke",
      startsOn: "2025-06-01",
      endsOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("InitiativesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new InitiativesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      seasonId: '00000000-0000-4000-8000-d92bcdd71be8',
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      dueOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ObjectivesRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ObjectivesRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      seasonId: '00000000-0000-4000-8000-d92bcdd71be8',
      departmentId: '00000000-0000-4000-8000-c6fc1b3e64c8',
      ownerId: '00000000-0000-4000-8000-b0ab4f7791b6',
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("ReviewsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new ReviewsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      seasonId: '00000000-0000-4000-8000-d92bcdd71be8',
      reviewType: "smoke",
      findings: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SeasonsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SeasonsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      startsOn: "2025-06-01",
      endsOn: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SquadPlansRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SquadPlansRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      seasonId: '00000000-0000-4000-8000-d92bcdd71be8',
      position: "smoke",
      notes: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
