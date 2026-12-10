import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createTestDatabase,
  hasTestDatabase,
  SKIP_REASON,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

/**
 * Schema smoke test for club-ethics-conduct-compliance: verifies every migration applied
 * and every domain table accepts a minimal row. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("club-ethics-conduct-compliance schema (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;

  before(async () => {
    t = await createTestDatabase("club-ethics-conduct-compliance");
  });

  after(async () => {
    await t?.drop();
  });

  it("creates all domain tables", async () => {
    const tables = [
      "ethics_policies",
      "ethics_acknowledgements",
      "ethics_declarations",
      "ethics_gifts_hospitality",
      "ethics_whistleblowing_reports",
      "ethics_investigations",
      "ethics_safeguarding_cases",
      "ethics_integrity_reports",
      "ethics_training_courses",
      "ethics_training_completions",
      "ethics_audits",
      "ethics_audit_actions",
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
    ["ethics_policies", `club_id, title, policy_type, version`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke', 'smoke'`],
    ["ethics_acknowledgements", `club_id, policy_id, person_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["ethics_declarations", `club_id, declarant_id, declaration_type`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["ethics_gifts_hospitality", `club_id, giver, recipient_id`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', '00000000-0000-4000-8000-000000000001'::uuid`],
    ["ethics_whistleblowing_reports", `club_id, category`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["ethics_investigations", `club_id, title, case_ref`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke'`],
    ["ethics_safeguarding_cases", `club_id, case_ref`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["ethics_integrity_reports", `club_id, title, integrity_type`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke'`],
    ["ethics_training_courses", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["ethics_training_completions", `club_id, course_id, person_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["ethics_audits", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["ethics_audit_actions", `club_id, audit_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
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
