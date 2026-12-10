import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createTestDatabase,
  hasTestDatabase,
  SKIP_REASON,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

/**
 * Schema smoke test for club-events-hospitality-community-engagement: verifies every migration applied
 * and every domain table accepts a minimal row. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("club-events-hospitality-community-engagement schema (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;

  before(async () => {
    t = await createTestDatabase("club-events-hospitality-commun");
  });

  after(async () => {
    await t?.drop();
  });

  it("creates all domain tables", async () => {
    const tables = [
      "cevent_events",
      "cevent_registrations",
      "cevent_guests",
      "cevent_appearances",
      "cevent_hospitality_packages",
      "cevent_partners",
      "cevent_expenditure",
      "cevent_event_reports",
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
    ["cevent_events", `club_id, title, event_type, starts_at`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke', '2025-01-01T00:00:00Z'`],
    ["cevent_registrations", `club_id, event_id, attendee_name`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["cevent_guests", `club_id, event_id, guest_name`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["cevent_appearances", `club_id, player_id, commitment_type`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["cevent_hospitality_packages", `club_id, name`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["cevent_partners", `club_id, name`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["cevent_expenditure", `club_id, event_id, description, amount`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 1`],
    ["cevent_event_reports", `club_id, event_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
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
