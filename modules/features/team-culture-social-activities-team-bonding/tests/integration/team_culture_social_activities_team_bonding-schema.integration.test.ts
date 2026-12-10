import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createTestDatabase,
  hasTestDatabase,
  SKIP_REASON,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

/**
 * Schema smoke test for team-culture-social-activities-team-bonding: verifies every migration applied
 * and every domain table accepts a minimal row. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("team-culture-social-activities-team-bonding schema (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;

  before(async () => {
    t = await createTestDatabase("team-culture-social-activities");
  });

  after(async () => {
    await t?.drop();
  });

  it("creates all domain tables", async () => {
    const tables = [
      "culture_events",
      "culture_dinner_plans",
      "culture_rsvps",
      "culture_dietary_requirements",
      "culture_transport",
      "culture_expenses",
      "culture_birthdays",
      "culture_celebrations",
      "culture_feedback",
      "culture_traditions",
      "culture_recognitions",
      "culture_social_budgets",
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
    ["culture_events", `club_id, title, event_type, starts_at`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke', '2025-01-01T00:00:00Z'`],
    ["culture_dinner_plans", `club_id, event_id, restaurant`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["culture_rsvps", `club_id, event_id, person_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["culture_dietary_requirements", `club_id, person_id, requirement`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["culture_transport", `club_id, event_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["culture_expenses", `club_id, event_id, description, amount`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 1`],
    ["culture_birthdays", `club_id, person_name, birthday`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', '2025-01-01T00:00:00Z'`],
    ["culture_celebrations", `club_id, title, celebration_type`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke'`],
    ["culture_feedback", `club_id, event_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["culture_traditions", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["culture_recognitions", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["culture_social_budgets", `club_id, season, amount`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 1`],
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
