import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createTestDatabase,
  hasTestDatabase,
  SKIP_REASON,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

/**
 * Schema smoke test for match-officials-competition-administration: verifies every migration applied
 * and every domain table accepts a minimal row. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("match-officials-competition-administration schema (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;

  before(async () => {
    t = await createTestDatabase("match-officials-competition-ad");
  });

  after(async () => {
    await t?.drop();
  });

  it("creates all domain tables", async () => {
    const tables = [
      "comp_competition_registrations",
      "comp_match_officials",
      "comp_correspondence",
      "comp_match_documents",
      "comp_competition_rules",
      "comp_disciplinary_notices",
      "comp_appeal_deadlines",
      "comp_eligibility_checks",
      "comp_deadlines",
      "comp_admin_reports",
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
    ["comp_competition_registrations", `club_id, competition, season`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke'`],
    ["comp_match_officials", `club_id, fixture_id, official_name, role`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke'`],
    ["comp_correspondence", `club_id, subject`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["comp_match_documents", `club_id, doc_type`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["comp_competition_rules", `club_id, competition, rule_key, version`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke', 'smoke'`],
    ["comp_disciplinary_notices", `club_id, player_id, notice_ref`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["comp_appeal_deadlines", `club_id, notice_id, due_on`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '2025-01-01T00:00:00Z'`],
    ["comp_eligibility_checks", `club_id, fixture_id, player_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["comp_deadlines", `club_id, title, due_on`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', '2025-01-01T00:00:00Z'`],
    ["comp_admin_reports", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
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
