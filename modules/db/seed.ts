import type { Client } from "pg";
import { loadSeedModules } from "./registry.ts";

/** Seeds that create fake people/accounts. Never run in production. */
const DEV_ONLY = new Set(["development", "test-accounts"]);

export async function runSeeds(
  db: Client,
  opts: { environment: string; clubId?: string },
  log: (line: string) => void = console.log,
): Promise<void> {
  const production = opts.environment === "production";
  const modules = await loadSeedModules();

  for (const m of modules) {
    const selected = m.seeds.filter(
      (s) => !(production && DEV_ONLY.has(s.id)),
    ) as never[];

    await db.query("BEGIN");
    try {
      const client = {
        query: async (text: string, params?: unknown[]) => {
          const r = await db.query(text, params as unknown[]);
          return { rows: r.rows, rowCount: r.rowCount ?? 0 };
        },
      };
      await m.applySeeds(
        client,
        { environment: opts.environment, clubId: opts.clubId },
        selected,
      );
      await db.query("COMMIT");
      log(`  seed  ${m.module}: ${selected.length} seed(s) applied`);
    } catch (error) {
      await db.query("ROLLBACK").catch(() => undefined);
      throw error;
    }
  }
}
