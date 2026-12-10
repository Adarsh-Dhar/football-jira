import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createTestDatabase,
  hasTestDatabase,
  SKIP_REASON,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

/**
 * Schema smoke test for fixture-matchweek-manager: verifies every migration applied
 * and every domain table accepts a minimal row. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("fixture-matchweek-manager schema (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;

  before(async () => {
    t = await createTestDatabase("fixture-matchweek-manager");
  });

  after(async () => {
    await t?.drop();
  });

  it("creates all domain tables", async () => {
    const tables = [
      "fixt_competitions",
      "fixt_fixtures",
      "fixt_matchweeks",
      "fixt_matchweek_tasks",
      "fixt_kickoff_changes",
      "fixt_matchday_squads",
      "fixt_match_reports",
      "fixt_reference_data",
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
    ["fixt_competitions", `club_id, name, season`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke'`],
    ["fixt_fixtures", `club_id, opponent, kickoff_at`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', '2025-01-01T00:00:00Z'`],
    ["fixt_matchweeks", `club_id, label, starts_on, ends_on`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', '2025-01-01T00:00:00Z', '2025-01-01T00:00:00Z'`],
    ["fixt_matchweek_tasks", `club_id, matchweek_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["fixt_kickoff_changes", `club_id, fixture_id, new_kickoff`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '2025-01-01T00:00:00Z'`],
    ["fixt_matchday_squads", `club_id, fixture_id, player_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["fixt_match_reports", `club_id, fixture_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["fixt_reference_data", `domain, key, label`, `'smoke', 'smoke', 'smoke'`],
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
