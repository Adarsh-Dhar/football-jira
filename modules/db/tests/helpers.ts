import { Client } from "pg";

import { MigrationRunner } from "../runner.ts";

/**
 * Integration-test database lifecycle.
 *
 * Each test file gets its own freshly created database (dropped on
 * teardown), migrated with the real runner, and reached through the
 * real app role - so row-level security is exercised for real.
 *
 * Needs TEST_ADMIN_DATABASE_URL (owner with CREATEDB) and DATABASE_URL
 * (app role credentials). Without them the suites skip.
 */
export const hasTestDatabase = Boolean(
  process.env.TEST_ADMIN_DATABASE_URL && process.env.DATABASE_URL,
);

export const SKIP_REASON =
  "set TEST_ADMIN_DATABASE_URL and DATABASE_URL (see .env.example)";

function withDatabase(url: string, name: string): string {
  const u = new URL(url);
  u.pathname = `/${name}`;
  return u.toString();
}

export interface TestDatabase {
  name: string;
  appUrl: string;
  ownerUrl: string;
  /** Owner connection (superuser/BYPASSRLS): seeds rows for any club. */
  owner: Client;
  drop(): Promise<void>;
}

export async function createTestDatabase(
  label: string,
): Promise<TestDatabase> {
  const adminUrl = process.env.TEST_ADMIN_DATABASE_URL!;
  const appRole =
    process.env.APP_DB_ROLE ??
    decodeURIComponent(new URL(process.env.DATABASE_URL!).username);
  const name = `matchday_test_${label}_${process.pid}`;

  const admin = new Client({ connectionString: adminUrl });
  await admin.connect();
  try {
    await admin.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    await admin.query(`CREATE DATABASE "${name}"`);
    await admin.query(
      `GRANT CONNECT ON DATABASE "${name}" TO ${appRole}`,
    );
  } finally {
    await admin.end();
  }

  const ownerUrl = withDatabase(adminUrl, name);
  const owner = new Client({ connectionString: ownerUrl });
  await owner.connect();

  const runner = new MigrationRunner(owner, {
    appRole,
    log: () => undefined,
  });
  await runner.up();

  return {
    name,
    ownerUrl,
    appUrl: withDatabase(process.env.DATABASE_URL!, name),
    owner,
    async drop() {
      await owner.end().catch(() => undefined);
      const a = new Client({ connectionString: adminUrl });
      await a.connect();
      try {
        await a.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
      } finally {
        await a.end();
      }
    },
  };
}

export const CLUB_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
export const CLUB_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

/**
 * Several modules enforce a composite FK into squad_players
 * (club_id, id). Repository tests reference a fixed player id, so
 * seed the squad row through the owner connection (RLS bypassed)
 * before exercising the dependent repository.
 */
export async function ensureSquadPlayer(
  t: TestDatabase,
  clubId: string,
  playerId: string,
): Promise<void> {
  await t.owner.query(
    `INSERT INTO squad_players (id, club_id, full_name, status)
     VALUES ($1, $2, 'Integration Test Player', 'active')
     ON CONFLICT (id) DO NOTHING`,
    [playerId, clubId],
  );
}
