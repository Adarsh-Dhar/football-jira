import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createTestDatabase,
  hasTestDatabase,
  SKIP_REASON,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

/**
 * Schema smoke test for medical-performance-coordination: verifies every migration applied
 * and every domain table accepts a minimal row. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("medical-performance-coordination schema (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;

  before(async () => {
    t = await createTestDatabase("medical-performance-coordinati");
  });

  after(async () => {
    await t?.drop();
  });

  it("creates all domain tables", async () => {
    const tables = [
      "medp_appointments",
      "medp_staff_rosters",
      "medp_availability_feed",
      "medp_clearance_requests",
      "medp_screening_schedules",
      "medp_matchday_cover",
      "medp_treatment_rooms",
      "medp_supplies",
      "medp_system_links",
      "medp_coordination_tasks",
      "medp_reference_data",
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
    ["medp_appointments", `club_id, player_id, appointment_type, scheduled_at`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke', '2025-01-01T00:00:00Z'`],
    ["medp_staff_rosters", `club_id, staff_id, shift_date`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, '2025-01-01T00:00:00Z'`],
    ["medp_availability_feed", `club_id, player_id, availability_status`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["medp_clearance_requests", `club_id, subject_id, request_type`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["medp_screening_schedules", `club_id, title, scheduled_on`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', '2025-01-01T00:00:00Z'`],
    ["medp_matchday_cover", `club_id, fixture_id, coverage_type`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["medp_treatment_rooms", `club_id, room, starts_at, ends_at`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', '2025-01-01T00:00:00Z', '2025-01-01T00:00:00Z'`],
    ["medp_supplies", `club_id, item`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["medp_system_links", `club_id, external_system, external_ref`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke'`],
    ["medp_coordination_tasks", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["medp_reference_data", `domain, key, label`, `'smoke', 'smoke', 'smoke'`],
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
