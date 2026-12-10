import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createTestDatabase,
  hasTestDatabase,
  SKIP_REASON,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

/**
 * Schema smoke test for player-performance-sports-science: verifies every migration applied
 * and every domain table accepts a minimal row. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("player-performance-sports-science schema (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;

  before(async () => {
    t = await createTestDatabase("player-performance-sports-scie");
  });

  after(async () => {
    await t?.drop();
  });

  it("creates all domain tables", async () => {
    const tables = [
      "perf_gps_imports",
      "perf_training_loads",
      "perf_workload_alerts",
      "perf_fitness_tests",
      "perf_fitness_results",
      "perf_programmes",
      "perf_objectives",
      "perf_review_meetings",
      "perf_recovery_activities",
      "perf_match_summaries",
      "perf_reference_data",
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
    ["perf_gps_imports", `club_id, source`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["perf_training_loads", `club_id, player_id, load_date`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '2025-01-01T00:00:00Z'`],
    ["perf_workload_alerts", `club_id, player_id, alert_type`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["perf_fitness_tests", `club_id, test_name`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["perf_fitness_results", `club_id, test_id, player_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["perf_programmes", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["perf_objectives", `club_id, player_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["perf_review_meetings", `club_id, meeting_on`, `'00000000-0000-4000-8000-000000000001'::uuid, '2025-01-01T00:00:00Z'`],
    ["perf_recovery_activities", `club_id, player_id, activity`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["perf_match_summaries", `club_id, fixture_id, player_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["perf_reference_data", `domain, key, label`, `'smoke', 'smoke', 'smoke'`],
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
