import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createTestDatabase,
  hasTestDatabase,
  SKIP_REASON,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

/**
 * Schema smoke test for season-planning-long-term-strategy: verifies every migration applied
 * and every domain table accepts a minimal row. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("season-planning-long-term-strategy schema (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;

  before(async () => {
    t = await createTestDatabase("season-planning-long-term-stra");
  });

  after(async () => {
    await t?.drop();
  });

  it("creates all domain tables", async () => {
    const tables = [
      "season_seasons",
      "season_objectives",
      "season_squad_plans",
      "season_calendar_entries",
      "season_budget_plans",
      "season_reviews",
      "season_initiatives",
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
    ["season_seasons", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["season_objectives", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["season_squad_plans", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["season_calendar_entries", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["season_budget_plans", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["season_reviews", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["season_initiatives", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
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
