import { Client } from "pg";

import {
  EXCLUDE_TABLES,
  ensureMarkerTables,
  introspectAll,
  listTenantTables,
} from "./core.ts";
import { scenarioErrors, seedPlayer360, type ScenarioContext } from "./scenarios.ts";

/**
 * MATCHDAY OS — Player 360 coverage runner.
 *
 * The scenario layer only runs on a fresh seed (service.ts skips it
 * once squad_players demo rows exist). This entry point re-runs JUST
 * the player360 step against an already-seeded club, so every squad
 * player picks up varied records across the modules the Player 360
 * profile aggregates. Inserted rows are recorded in demo_seed_records
 * under a new demo_seed_runs row, so `demo:reset` still removes them.
 *
 *   npm run demo:player360 -- --club-id <uuid>
 */

const DATABASE_URL =
  process.env.MIGRATION_DATABASE_URL ??
  process.env.DATABASE_URL ??
  "postgres://matchday_owner:change-me-owner@localhost:5433/matchday";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return undefined;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : "true";
}

async function main(): Promise<void> {
  const clubId = arg("club-id") ?? "11111111-1111-4111-8111-111111111111";
  const db = new Client({ connectionString: DATABASE_URL });
  await db.connect();
  try {
    await db.query("SELECT set_config('app.club_id', $1, false)", [clubId]);
    await ensureMarkerTables(db);

    const run = await db.query<{ id: string }>(
      `INSERT INTO demo_seed_runs (club_id, mode)
       VALUES ($1, 'player360') RETURNING id::text AS id`,
      [clubId],
    );
    const runId = run.rows[0]!.id;

    await db.query("BEGIN");
    try {
      const tables = (await listTenantTables(db)).filter(
        (t) => !t.startsWith("demo_seed_") && !EXCLUDE_TABLES.has(t),
      );
      const infos = await introspectAll(db, tables);

      const players = await db.query<{
        id: string;
        full_name: string;
        position: string | null;
      }>(
        `SELECT id::text AS id, full_name, position
           FROM squad_players WHERE club_id=$1 ORDER BY squad_number NULLS LAST, full_name`,
        [clubId],
      );
      const fixtures = await db.query<{
        id: string;
        opponent: string | null;
        kickoff_at: string | null;
        status: string | null;
      }>(
        `SELECT id::text AS id, opponent, kickoff_at::text AS kickoff_at, status
           FROM fixt_fixtures WHERE club_id=$1 ORDER BY kickoff_at`,
        [clubId],
      );
      const squads = await db.query<{ id: string; squad_type: string | null; name: string | null }>(
        `SELECT id::text AS id, squad_type, name FROM squad_squads
          WHERE club_id=$1 ORDER BY created_at`,
        [clubId],
      );

      const ctx: ScenarioContext = {
        clubId,
        runId,
        infos,
        allTables: new Set(infos.keys()),
        ids: new Map(),
        players: players.rows.map((p, i) => ({
          id: p.id,
          name: p.full_name,
          role: i % 7 === 2 ? "injured_rehab" : "available",
        })),
        staff: [],
        fixtures: fixtures.rows.map((f) => ({
          id: f.id,
          label: f.opponent ?? "fixture",
          kickoff: f.kickoff_at ?? "",
          home: true,
          status: f.status === "played" ? "played" : "scheduled",
        })),
        departments: new Map(),
        seasonId: "",
        competitionId: "",
        firstTeamSquadId:
          squads.rows.find((s) => s.squad_type === "first_team")?.id ??
          squads.rows[0]?.id ??
          "",
        reservesSquadId:
          squads.rows.find((s) => s.squad_type !== "first_team")?.id ??
          squads.rows[1]?.id ??
          "",
        stadiumFacilityId: "",
        trainingFacilityId: "",
        supplierIds: [],
        budgetId: "",
        matchweekIds: [],
        academyTeamIds: [],
        academyCoachIds: [],
        academyPlayers: [],
      };

      await seedPlayer360(db, ctx);
      await db.query("COMMIT");
      const errs = scenarioErrors();
      console.log(`[player360] run ${runId} committed for club ${clubId}`);
      if (errs.length > 0) {
        console.log(`[player360] ${errs.length} row error(s):`);
        for (const e of errs.slice(0, 20)) {
          console.log(`  [${e.scenario}] ${e.table}: ${e.error.slice(0, 140)}`);
        }
      }
    } catch (err) {
      await db.query("ROLLBACK").catch(() => undefined);
      throw err;
    }
  } finally {
    await db.end();
  }
}

main().catch((err) => {
  console.error("[player360] fatal:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
