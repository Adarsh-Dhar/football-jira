import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createTestDatabase,
  hasTestDatabase,
  SKIP_REASON,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

/**
 * Schema smoke test for department-management: verifies every migration applied
 * and every domain table accepts a minimal row. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("department-management schema (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;

  before(async () => {
    t = await createTestDatabase("department-management");
  });

  after(async () => {
    await t?.drop();
  });

  it("creates all domain tables", async () => {
    const tables = [
      "dept_departments",
      "dept_members",
      "dept_responsibilities",
      "dept_objectives",
      "dept_cross_department_requests",
      "dept_reference_data",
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
    ["dept_departments", `club_id, name, code`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke'`],
    ["dept_members", `club_id, department_id, person_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["dept_responsibilities", `club_id, department_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["dept_objectives", `club_id, department_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["dept_cross_department_requests", `club_id, from_department_id, to_department_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["dept_reference_data", `domain, key, label`, `'smoke', 'smoke', 'smoke'`],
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
