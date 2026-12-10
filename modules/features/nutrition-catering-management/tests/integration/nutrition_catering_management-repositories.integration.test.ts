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
import { CateringOrdersRepository } from "../../repositories/catering-orders.repository.ts";
import { DietaryRequirementsRepository } from "../../repositories/dietary-requirements.repository.ts";
import { FeedbackRepository } from "../../repositories/feedback.repository.ts";
import { MatchdayCateringRepository } from "../../repositories/matchday-catering.repository.ts";
import { MealPlansRepository } from "../../repositories/meal-plans.repository.ts";
import { MenusRepository } from "../../repositories/menus.repository.ts";
import { StockItemsRepository } from "../../repositories/stock-items.repository.ts";
import { SupplementApprovalsRepository } from "../../repositories/supplement-approvals.repository.ts";

/**
 * Repository round-trip tests for nutrition-catering-management: every domain
 * repository creates a row, reads it back by id and proves
 * tenant isolation (other clubs cannot see it). Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("nutrition-catering-management repositories (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;
  let app: PgDatabase;

  const as = <T>(club: string, fn: () => Promise<T>) =>
    runWithClubContext(club, fn);

  before(async () => {
    t = await createTestDatabase("nutrition-catering-management-repos");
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

  it("CateringOrdersRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new CateringOrdersRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      supplierId: '00000000-0000-4000-8000-fc1f92ad2096',
      eventRef: "smoke",
      orderDate: "2025-06-01",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("DietaryRequirementsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new DietaryRequirementsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      personId: '00000000-0000-4000-8000-15c658d3609c',
      requirementType: "smoke",
      notes: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("FeedbackRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new FeedbackRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      mealPlanId: '00000000-0000-4000-8000-99e61a494ffc',
      rating: 1,
      comments: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MatchdayCateringRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MatchdayCateringRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      fixtureId: '00000000-0000-4000-8000-e6d60b72e828',
      mealType: "smoke",
      servingTime: "10:00:00",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MealPlansRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MealPlansRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      title: "smoke",
      planDate: "2025-06-01",
      mealType: "smoke",
      audience: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("MenusRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new MenusRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      mealType: "smoke",
      items: {},
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("StockItemsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new StockItemsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      name: "smoke",
      quantity: 1,
      unit: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });

  it("SupplementApprovalsRepository create/findById round-trips", async () => {
    await as(CLUB_A, async () => {
      const db = await app.factory();
      const repo = new SupplementApprovalsRepository(db);
      const created = await repo.create({
      clubId: CLUB_A,
      playerId: '00000000-0000-4000-8000-5e039910d669',
      product: "smoke",
      reason: "smoke",
      });
      const fetched = await repo.findById(CLUB_A, created.id);
      assert.equal(fetched?.id, created.id);
      const other = await repo.findById(CLUB_B, created.id);
      assert.equal(other, null);
    });
  });
});
