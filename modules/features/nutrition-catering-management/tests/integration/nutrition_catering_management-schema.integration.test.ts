import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createTestDatabase,
  hasTestDatabase,
  SKIP_REASON,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

/**
 * Schema smoke test for nutrition-catering-management: verifies every migration applied
 * and every domain table accepts a minimal row. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("nutrition-catering-management schema (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;

  before(async () => {
    t = await createTestDatabase("nutrition-catering-management");
  });

  after(async () => {
    await t?.drop();
  });

  it("creates all domain tables", async () => {
    const tables = [
      "nutr_menus",
      "nutr_meal_plans",
      "nutr_dietary_requirements",
      "nutr_catering_orders",
      "nutr_matchday_catering",
      "nutr_stock_items",
      "nutr_supplement_approvals",
      "nutr_feedback",
    ];
    for (const table of tables) {
      const result = await t.owner.query(
        "SELECT to_regclass($1) AS reg",
        [`public.${table}`],
      );
      assert.ok(
        result.rows[0].reg,
        `${table} was not created by migrations`,
      );
    }
  });

  it("accepts a minimal row in every domain table", async () => {
    // FK triggers off so rows can be inserted in any order; the
    // point is to prove columns, defaults and CHECK constraints
    // accept real writes.
    await t.owner.query("BEGIN");
    await t.owner.query(
      "SET LOCAL session_replication_role = replica",
    );
    const rows: Array<[string, string, string]> = [
    ["nutr_menus", `club_id, name`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["nutr_meal_plans", `club_id, title, plan_date, meal_type`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', '2025-01-01T00:00:00Z', 'smoke'`],
    ["nutr_dietary_requirements", `club_id, person_id, requirement_type`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["nutr_catering_orders", `club_id`, `'00000000-0000-4000-8000-000000000001'::uuid`],
    ["nutr_matchday_catering", `club_id, fixture_id, meal_type`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["nutr_stock_items", `club_id, name`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["nutr_supplement_approvals", `club_id, player_id, product`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["nutr_feedback", `club_id`, `'00000000-0000-4000-8000-000000000001'::uuid`],
    ];
    for (const [table, cols, vals] of rows) {
      await t.owner.query(
        `INSERT INTO ${table} (${cols}) VALUES (${vals})`,
      );
    }
    await t.owner.query("COMMIT");

    for (const [table] of rows) {
      const result = await t.owner.query(
        `SELECT COUNT(*)::int AS n FROM ${table}`,
      );
      assert.ok(result.rows[0].n >= 1, `${table} read-back failed`);
    }
  });
});
