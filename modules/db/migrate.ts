// Migration CLI.
//   tsx db/migrate.ts up [--module <name>] [--allow-drift]
//   tsx db/migrate.ts down [N | --all] [--module <name>]
//   tsx db/migrate.ts status [--verbose]
//   tsx db/migrate.ts check            (fails if RLS is missing anywhere)
//   tsx db/migrate.ts rls [--force]    (re-apply row-level security)
//   tsx db/migrate.ts seed [--club-id <uuid>]
//   tsx db/migrate.ts reset --yes      (dev/test only)
//
// Always connects with MIGRATION_DATABASE_URL (the owner role), never
// the app URL.
import { Client } from "pg";
import { parseArgs } from "node:util";

import { MigrationRunner } from "./runner.ts";
import { runSeeds } from "./seed.ts";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    module: { type: "string" },
    all: { type: "boolean", default: false },
    verbose: { type: "boolean", default: false },
    force: { type: "boolean", default: false },
    yes: { type: "boolean", default: false },
    "allow-drift": { type: "boolean", default: false },
    "club-id": { type: "string" },
  },
});

const [command = "status", arg] = positionals;

const url = process.env.MIGRATION_DATABASE_URL;
if (!url) {
  console.error(
    "MIGRATION_DATABASE_URL is not set. Migrations must run as the owner role,\n" +
      "not the app role in DATABASE_URL.",
  );
  process.exit(2);
}

const db = new Client({
  connectionString: url,
  ssl: ["true", "1"].includes((process.env.DATABASE_SSL ?? "").toLowerCase())
    ? { rejectUnauthorized: true }
    : undefined,
  application_name: "matchday-migrate",
});

async function main(): Promise<number> {
  await db.connect();
  const runner = new MigrationRunner(db, {
    appRole: process.env.APP_DB_ROLE ?? "matchday_app",
  });

  switch (command) {
    case "up": {
      const n = await runner.up({
        module: values.module,
        allowDrift: values["allow-drift"],
      });
      console.log(n === 0 ? "Nothing to apply." : `Applied ${n} migration(s).`);
      return 0;
    }
    case "down": {
      const steps = arg ? Number(arg) : 1;
      if (!values.all && (!Number.isInteger(steps) || steps < 1)) {
        throw new Error(`down expects a positive integer, got "${arg}"`);
      }
      const n = await runner.down({
        steps,
        all: values.all,
        module: values.module,
      });
      console.log(`Rolled back ${n} migration(s).`);
      return 0;
    }
    case "status": {
      const s = await runner.status(values.verbose);
      return s.drifted > 0 || s.orphaned > 0 ? 1 : 0;
    }
    case "check":
      return (await runner.check()) ? 0 : 1;
    case "rls":
      await runner.rls(values.force);
      return 0;
    case "seed":
      await runSeeds(db, {
        environment: process.env.NODE_ENV ?? "development",
        clubId: values["club-id"],
      });
      return 0;
    case "reset":
      if (!values.yes) {
        throw new Error("reset drops everything; pass --yes to confirm");
      }
      await runner.reset();
      return 0;
    default:
      throw new Error(`Unknown command "${command}"`);
  }
}

let code = 1;
try {
  code = await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
} finally {
  await db.end().catch(() => undefined);
}
process.exit(code);
