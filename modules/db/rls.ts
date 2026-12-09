import type { Client } from "pg";

/**
 * Tables whose club_id is nullable AND where NULL means "global row
 * visible to every club" (reference data, shared templates). Any
 * club may read them; only its own club's rows may be written.
 *
 * Every other table with a nullable club_id (audit_logs, event_outbox,
 * idempotency_records) is treated strictly: NULL-club rows are
 * invisible to the app role and are managed by the owner/worker role.
 */
export const GLOBAL_READABLE_TABLES: ReadonlySet<string> = new Set([
  "academy_reference_data",
  "assessment_templates",
]);

/** Tables with a club_id column that must never get the generic policy. */
const EXCLUDED = new Set(["schema_migrations"]);

interface TenantTable {
  name: string;
  nullable: boolean;
}

export async function listTenantTables(
  db: Client,
): Promise<TenantTable[]> {
  const r = await db.query<{ table_name: string; is_nullable: string }>(
    `SELECT c.table_name, c.is_nullable
       FROM information_schema.columns c
       JOIN information_schema.tables t
         ON t.table_schema = c.table_schema
        AND t.table_name = c.table_name
      WHERE c.table_schema = 'public'
        AND c.column_name = 'club_id'
        AND t.table_type = 'BASE TABLE'
      ORDER BY c.table_name`,
  );
  return r.rows
    .filter((row) => !EXCLUDED.has(row.table_name))
    .map((row) => ({
      name: row.table_name,
      nullable: row.is_nullable === "YES",
    }));
}

function quote(ident: string): string {
  return `"${ident.replace(/"/g, '""')}"`;
}

function policySql(t: TenantTable): string {
  const table = quote(t.name);
  if (t.nullable && GLOBAL_READABLE_TABLES.has(t.name)) {
    return `CREATE POLICY club_isolation ON ${table}
      USING (club_id IS NULL OR club_id = app_current_club_id())
      WITH CHECK (club_id = app_current_club_id())`;
  }
  return `CREATE POLICY club_isolation ON ${table}
    USING (club_id = app_current_club_id())
    WITH CHECK (club_id = app_current_club_id())`;
}

export interface RlsResult {
  applied: string[];
  skipped: number;
  unreadableNullable: string[];
}

/**
 * Idempotent: enables + forces RLS and installs the club_isolation
 * policy on every public table that has a club_id column. Tables that
 * already have the policy are skipped unless force is set (use force
 * after changing the policy definition above).
 */
export async function applyRowLevelSecurity(
  db: Client,
  opts: { force?: boolean } = {},
): Promise<RlsResult> {
  const tables = await listTenantTables(db);
  const existing = await db.query<{ tablename: string }>(
    `SELECT tablename FROM pg_policies
      WHERE schemaname = 'public' AND policyname = 'club_isolation'`,
  );
  const have = new Set(existing.rows.map((r) => r.tablename));

  const result: RlsResult = {
    applied: [],
    skipped: 0,
    unreadableNullable: [],
  };

  await db.query("BEGIN");
  try {
    for (const t of tables) {
      if (t.nullable && !GLOBAL_READABLE_TABLES.has(t.name)) {
        result.unreadableNullable.push(t.name);
      }
      if (have.has(t.name) && !opts.force) {
        result.skipped++;
        continue;
      }
      const table = quote(t.name);
      await db.query(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`);
      await db.query(`ALTER TABLE ${table} FORCE ROW LEVEL SECURITY`);
      await db.query(`DROP POLICY IF EXISTS club_isolation ON ${table}`);
      await db.query(policySql(t));
      result.applied.push(t.name);
    }
    await db.query("COMMIT");
  } catch (error) {
    await db.query("ROLLBACK").catch(() => undefined);
    throw error;
  }
  return result;
}

export interface RlsCheck {
  tenantTables: number;
  missing: string[];
  unscopedTables: string[];
}

/** Read-only audit used by `db:check` and CI. */
export async function checkRowLevelSecurity(
  db: Client,
): Promise<RlsCheck> {
  const tenant = await listTenantTables(db);
  const names = new Set(tenant.map((t) => t.name));

  const state = await db.query<{
    relname: string;
    relrowsecurity: boolean;
    relforcerowsecurity: boolean;
  }>(
    `SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity
       FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'`,
  );
  const policies = await db.query<{ tablename: string }>(
    `SELECT DISTINCT tablename FROM pg_policies WHERE schemaname = 'public'`,
  );
  const withPolicy = new Set(policies.rows.map((p) => p.tablename));

  const missing: string[] = [];
  const unscoped: string[] = [];
  for (const row of state.rows) {
    if (row.relname === "schema_migrations") continue;
    if (names.has(row.relname)) {
      if (
        !row.relrowsecurity ||
        !row.relforcerowsecurity ||
        !withPolicy.has(row.relname)
      ) {
        missing.push(row.relname);
      }
    } else if (row.relname !== "clubs") {
      unscoped.push(row.relname);
    }
  }
  return {
    tenantTables: names.size,
    missing: missing.sort(),
    unscopedTables: unscoped.sort(),
  };
}

const ROLE_RE = /^[a-z_][a-z0-9_]*$/;

/**
 * Grants the app role the minimum it needs. Run after every `up`
 * (idempotent), so it also survives `reset` and managed databases where
 * the init script never ran. No-op when the role does not exist.
 */
export async function ensureAppGrants(
  db: Client,
  appRole: string,
): Promise<boolean> {
  if (!ROLE_RE.test(appRole)) {
    throw new Error(`Unsafe role name: ${appRole}`);
  }
  const exists = await db.query(
    "SELECT 1 FROM pg_roles WHERE rolname = $1",
    [appRole],
  );
  if (exists.rowCount === 0) return false;

  await db.query(`GRANT USAGE ON SCHEMA public TO ${appRole}`);
  await db.query(
    `GRANT SELECT, INSERT, UPDATE, DELETE
       ON ALL TABLES IN SCHEMA public TO ${appRole}`,
  );
  await db.query(
    `ALTER DEFAULT PRIVILEGES IN SCHEMA public
       GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${appRole}`,
  );
  // The ledger is the migration runner's, never the app's.
  await db.query(
    `REVOKE ALL ON TABLE schema_migrations FROM ${appRole}`,
  );
  return true;
}
