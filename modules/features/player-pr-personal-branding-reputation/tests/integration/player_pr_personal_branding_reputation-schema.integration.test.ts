import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createTestDatabase,
  hasTestDatabase,
  SKIP_REASON,
  type TestDatabase,
} from "../../../../db/tests/helpers.ts";

/**
 * Schema smoke test for player-pr-personal-branding-reputation: verifies every migration applied
 * and every domain table accepts a minimal row. Skips unless
 * TEST_ADMIN_DATABASE_URL and DATABASE_URL are set.
 */
describe("player-pr-personal-branding-reputation schema (real Postgres)", {
  skip: hasTestDatabase ? false : SKIP_REASON,
}, () => {
  let t: TestDatabase;

  before(async () => {
    t = await createTestDatabase("player-pr-personal-branding-re");
  });

  after(async () => {
    await t?.drop();
  });

  it("creates all domain tables", async () => {
    const tables = [
      "ppr_brand_profiles",
      "ppr_media_requests",
      "ppr_media_appearances",
      "ppr_briefings",
      "ppr_media_training",
      "ppr_content_calendar",
      "ppr_reputation_incidents",
      "ppr_statements",
      "ppr_sponsor_obligations",
      "ppr_brand_partnerships",
      "ppr_asset_library",
      "ppr_image_rights_consents",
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
    ["ppr_brand_profiles", `club_id, player_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["ppr_media_requests", `club_id, outlet, request_type`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke'`],
    ["ppr_media_appearances", `club_id, player_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["ppr_briefings", `club_id, appearance_id`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid`],
    ["ppr_media_training", `club_id, session_on`, `'00000000-0000-4000-8000-000000000001'::uuid, '2025-01-01T00:00:00Z'`],
    ["ppr_content_calendar", `club_id, title, platform`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke', 'smoke'`],
    ["ppr_reputation_incidents", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["ppr_statements", `club_id, title`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["ppr_sponsor_obligations", `club_id, player_id, sponsor`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["ppr_brand_partnerships", `club_id, player_id, partner`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["ppr_asset_library", `club_id, asset_type`, `'00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
    ["ppr_image_rights_consents", `club_id, player_id, scope`, `'00000000-0000-4000-8000-000000000001'::uuid, '00000000-0000-4000-8000-000000000001'::uuid, 'smoke'`],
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
