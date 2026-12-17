import {
  getVerifyReport,
  resetDemoData,
  seedClub,
} from "./service.js";
import { formatVerifyReport } from "./verify.js";

/**
 * MATCHDAY OS — Demo Club Setup CLI.
 *
 *   npm run demo:seed   -- --club-id <uuid> [--rows-per-table N]
 *   npm run demo:verify -- --club-id <uuid> [--json]
 *   npm run demo:reset  -- --club-id <uuid> [--confirm]
 *
 * Connects as the migration/owner role and sets app.club_id at session
 * level so FORCE ROW LEVEL SECURITY policies evaluate correctly.
 * Refuses NODE_ENV=production unless --force is passed.
 */

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return undefined;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : "true";
}

function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

async function main(): Promise<void> {
  const cmd = process.argv[2];
  const clubId = arg("club-id");
  if (!clubId) {
    console.error(
      "Usage: tsx db/demo/cli.ts seed|verify|reset --club-id <uuid> [options]",
    );
    process.exitCode = 2;
    return;
  }
  if (process.env.NODE_ENV === "production" && !hasFlag("force")) {
    console.error("[demo] refusing to run demo seed in production (pass --force to override)");
    process.exitCode = 2;
    return;
  }

  if (cmd === "seed") {
    const rowsPerTable = Number(arg("rows-per-table") ?? "0") || undefined;
    await seedClub(clubId, {
      rowsPerTable,
      onLog: (line) => console.log(line),
    });
    const report = await getVerifyReport(clubId);
    console.log(formatVerifyReport(report));
  } else if (cmd === "verify") {
    const report = await getVerifyReport(clubId);
    console.log(hasFlag("json") ? JSON.stringify(report, null, 2) : formatVerifyReport(report));
  } else if (cmd === "reset") {
    if (!hasFlag("confirm")) {
      console.error("[demo] reset requires --confirm (deletes only demo-seeded rows).");
      process.exitCode = 2;
      return;
    }
    const summary = await resetDemoData(clubId);
    console.log(
      `[demo] reset complete: ${summary.deletedRows} rows removed across ` +
        `${summary.tablesAffected} tables; ${summary.markersDeleted} markers, ` +
        `${summary.runsDeleted} runs deleted.`,
    );
    if (summary.blockedTables.length > 0) {
      console.warn(
        `[demo] reset incomplete: ${summary.blockedTables.length} tables still ` +
          `have demo rows (FK-blocked): ${summary.blockedTables.join(", ")}`,
      );
    }
  } else {
    console.error(`Unknown command: ${cmd ?? "(none)"}`);
    process.exitCode = 2;
  }
}

main().catch((err) => {
  console.error("[demo] fatal:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
