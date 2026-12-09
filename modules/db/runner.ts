import { Client } from "pg";

import {
  applyRowLevelSecurity,
  checkRowLevelSecurity,
  ensureAppGrants,
} from "./rls.ts";
import { loadMigrations, type LoadedMigration } from "./registry.ts";

const LOCK_KEY = "matchday:migrations";

export interface RunnerOptions {
  appRole: string;
  log?: (line: string) => void;
}

interface LedgerRow {
  seq: string;
  module: string;
  id: string;
  name: string;
  checksum: string;
  applied_at: Date;
}

export class MigrationRunner {
  private readonly log: (line: string) => void;

  constructor(
    private readonly db: Client,
    private readonly opts: RunnerOptions,
  ) {
    this.log = opts.log ?? ((line) => console.log(line));
  }

  /** Serialises runners: two deploys can never migrate at once. */
  private async withLock<T>(fn: () => Promise<T>): Promise<T> {
    await this.db.query("SELECT pg_advisory_lock(hashtext($1))", [LOCK_KEY]);
    try {
      return await fn();
    } finally {
      await this.db
        .query("SELECT pg_advisory_unlock(hashtext($1))", [LOCK_KEY])
        .catch(() => undefined);
    }
  }

  private async ensureLedger(): Promise<void> {
    await this.db.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        seq bigserial NOT NULL UNIQUE,
        module text NOT NULL,
        id text NOT NULL,
        name text NOT NULL,
        checksum text NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (module, id)
      )`);
  }

  private async ledger(): Promise<LedgerRow[]> {
    const r = await this.db.query<LedgerRow>(
      "SELECT seq, module, id, name, checksum, applied_at FROM schema_migrations ORDER BY seq",
    );
    return r.rows;
  }

  private async runInTx(
    statements: readonly string[],
    finish: string,
    params: unknown[],
  ): Promise<void> {
    await this.db.query("BEGIN");
    try {
      for (const stmt of statements) {
        await this.db.query(stmt);
      }
      await this.db.query(finish, params);
      await this.db.query("COMMIT");
    } catch (error) {
      await this.db.query("ROLLBACK").catch(() => undefined);
      throw error;
    }
  }

  async up(filter: { module?: string; allowDrift?: boolean } = {}): Promise<number> {
    return this.withLock(async () => {
      await this.ensureLedger();
      const all = await loadMigrations();
      const applied = await this.ledger();
      const byKey = new Map(applied.map((a) => [`${a.module}/${a.id}`, a]));

      // An applied migration whose text changed is a red flag: the
      // database no longer matches the code that claims to describe it.
      const drifted = all.filter((m) => {
        const row = byKey.get(`${m.module}/${m.id}`);
        return row && row.checksum !== m.checksum;
      });
      if (drifted.length > 0 && !filter.allowDrift) {
        throw new Error(
          `Applied migrations were edited after running:\n` +
            drifted.map((m) => `  - ${m.module}/${m.id}`).join("\n") +
            `\nWrite a new migration instead, or pass --allow-drift to accept.`,
        );
      }

      const pending = all.filter(
        (m) =>
          !byKey.has(`${m.module}/${m.id}`) &&
          (!filter.module || m.module === filter.module),
      );

      let count = 0;
      for (const m of pending) {
        const started = Date.now();
        try {
          await this.runInTx(
            m.up,
            `INSERT INTO schema_migrations (module, id, name, checksum)
             VALUES ($1, $2, $3, $4)`,
            [m.module, m.id, m.name, m.checksum],
          );
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          throw new Error(
            `Migration ${m.module}/${m.id} failed (rolled back): ${msg}`,
          );
        }
        count++;
        this.log(`  up    ${m.module}/${m.id} (${Date.now() - started}ms)`);
      }

      await this.afterUp(count > 0);
      return count;
    });
  }

  /** Grants + RLS, run after every `up` so new tables are covered. */
  private async afterUp(changed: boolean): Promise<void> {
    const granted = await ensureAppGrants(this.db, this.opts.appRole);
    const rls = await applyRowLevelSecurity(this.db);
    if (changed || rls.applied.length > 0) {
      this.log(
        `  rls   ${rls.applied.length} table(s) secured, ${rls.skipped} already done` +
          (granted ? `, grants refreshed for ${this.opts.appRole}` : ""),
      );
    }
    if (!granted) {
      this.log(
        `  warn  role "${this.opts.appRole}" does not exist; no app grants applied`,
      );
    }
  }

  async down(opts: { steps?: number; all?: boolean; module?: string }): Promise<number> {
    return this.withLock(async () => {
      await this.ensureLedger();
      const all = await loadMigrations();
      const defs = new Map(all.map((m) => [`${m.module}/${m.id}`, m]));
      let rows = (await this.ledger()).reverse();
      if (opts.module) rows = rows.filter((r) => r.module === opts.module);
      const take = opts.all ? rows : rows.slice(0, opts.steps ?? 1);

      let count = 0;
      for (const row of take) {
        const def: LoadedMigration | undefined = defs.get(
          `${row.module}/${row.id}`,
        );
        if (!def) {
          throw new Error(
            `Cannot roll back ${row.module}/${row.id}: not found in code`,
          );
        }
        const started = Date.now();
        try {
          await this.runInTx(
            def.down,
            "DELETE FROM schema_migrations WHERE module = $1 AND id = $2",
            [row.module, row.id],
          );
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          throw new Error(
            `Rollback ${row.module}/${row.id} failed (rolled back): ${msg}`,
          );
        }
        count++;
        this.log(`  down  ${row.module}/${row.id} (${Date.now() - started}ms)`);
      }
      return count;
    });
  }

  async status(verbose = false): Promise<{ pending: number; drifted: number; orphaned: number }> {
    await this.ensureLedger();
    const all = await loadMigrations();
    const applied = await this.ledger();
    const byKey = new Map(applied.map((a) => [`${a.module}/${a.id}`, a]));
    const codeKeys = new Set(all.map((m) => `${m.module}/${m.id}`));

    const perModule = new Map<string, { done: number; pending: number }>();
    let drifted = 0;
    for (const m of all) {
      const e = perModule.get(m.module) ?? { done: 0, pending: 0 };
      const row = byKey.get(`${m.module}/${m.id}`);
      if (row) {
        e.done++;
        if (row.checksum !== m.checksum) {
          drifted++;
          this.log(`  DRIFT ${m.module}/${m.id}`);
        }
      } else {
        e.pending++;
        if (verbose) this.log(`  pending ${m.module}/${m.id}`);
      }
      perModule.set(m.module, e);
    }
    const orphans = applied.filter((a) => !codeKeys.has(`${a.module}/${a.id}`));
    for (const o of orphans) this.log(`  ORPHAN ${o.module}/${o.id} (applied, not in code)`);

    let pending = 0;
    for (const [module, e] of perModule) {
      pending += e.pending;
      this.log(
        `  ${module.padEnd(50)} ${String(e.done).padStart(3)} applied, ${String(e.pending).padStart(3)} pending`,
      );
    }
    const role = await this.db.query<{ rolsuper: boolean; rolbypassrls: boolean }>(
      "SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user",
    );
    const r = role.rows[0];
    if (r && !(r.rolsuper || r.rolbypassrls)) {
      this.log(
        "  warn  migration role cannot bypass RLS; seeds that write club rows need app.club_id set",
      );
    }
    return { pending, drifted, orphaned: orphans.length };
  }

  async rls(force: boolean): Promise<void> {
    await this.withLock(async () => {
      const r = await applyRowLevelSecurity(this.db, { force });
      this.log(`  rls   ${r.applied.length} applied, ${r.skipped} unchanged`);
      for (const t of r.unreadableNullable) {
        this.log(`  note  ${t}: nullable club_id, NULL rows hidden from app role`);
      }
    });
  }

  async check(): Promise<boolean> {
    const c = await checkRowLevelSecurity(this.db);
    this.log(`  ${c.tenantTables} tenant tables with club_id`);
    if (c.missing.length > 0) {
      this.log(`  FAIL ${c.missing.length} without enforced RLS:`);
      for (const t of c.missing) this.log(`    - ${t}`);
    }
    this.log(
      `  ${c.unscopedTables.length} tables have no club_id and are not row-isolated`,
    );
    return c.missing.length === 0;
  }

  async reset(): Promise<void> {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Refusing to reset: NODE_ENV=production");
    }
    await this.withLock(async () => {
      await this.db.query("DROP SCHEMA public CASCADE");
      await this.db.query("CREATE SCHEMA public");
      this.log("  reset schema public dropped and recreated");
    });
  }
}
