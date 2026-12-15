import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const FEATURES = path.join(ROOT, "features");

/**
 * Modules that own the shared reference records other modules point at
 * (players, staff, fixtures, departments, club structure). They run
 * right after `platform`; everything else follows alphabetically.
 *
 * Reference integrity is enforced in two layers. Application-level:
 * dependent services call the shared/domain-references assert* helpers
 * (assertSquadPlayerExists, assertStaffExists, assertFixtureExists,
 * assertDepartmentExists, assertCompetitionExists, ...) on create()
 * and update() whenever a referenced id is set or changed; each helper
 * queries by (club_id, id) so cross-club references can never satisfy
 * the check. Database-level: owner tables carry composite unique
 * constraints on (club_id, id) and dependent modules add composite
 * foreign keys (club_id, <ref>_id) REFERENCES <owner> (club_id, id)
 * ON DELETE RESTRICT, so historical medical, legal, contractual and
 * financial records can never point at a missing or foreign-club row.
 * This ordering guarantee is what makes those FKs safe: owner tables
 * always exist before dependent migrations run.
 */
export const REFERENCE_OWNERS = [
  "club-structure-hierarchy-governance",
  "department-management",
  "squad-player-coordination",
  "staff-management-human-resources",
  "fixture-matchweek-manager",
] as const;

export interface RawMigration {
  id: string;
  name: string;
  up: readonly string[];
  down: readonly string[];
}

export interface LoadedMigration extends RawMigration {
  module: string;
  checksum: string;
}

function checksum(m: RawMigration): string {
  return createHash("sha256")
    .update(JSON.stringify([m.id, m.up, m.down]))
    .digest("hex");
}

export function moduleOrder(): string[] {
  const featureModules = readdirSync(FEATURES, { withFileTypes: true })
    .filter(
      (d) =>
        d.isDirectory() &&
        existsSync(
          path.join(FEATURES, d.name, "database", "migrations", "index.ts"),
        ),
    )
    .map((d) => d.name)
    .sort();

  const owners = REFERENCE_OWNERS.filter((m) => featureModules.includes(m));
  const rest = featureModules.filter(
    (m) => !(owners as readonly string[]).includes(m),
  );
  return ["platform", ...owners, ...rest];
}

function migrationsIndex(module: string): string {
  return module === "platform"
    ? path.join(ROOT, "platform", "database", "migrations", "index.ts")
    : path.join(FEATURES, module, "database", "migrations", "index.ts");
}

export async function loadMigrations(): Promise<LoadedMigration[]> {
  const out: LoadedMigration[] = [];
  const seen = new Set<string>();

  for (const module of moduleOrder()) {
    const mod = (await import(
      pathToFileURL(migrationsIndex(module)).href
    )) as { migrations: readonly RawMigration[] };

    for (const m of mod.migrations) {
      const key = `${module}/${m.id}`;
      if (seen.has(key)) {
        throw new Error(`Duplicate migration ${key}`);
      }
      seen.add(key);
      out.push({ ...m, module, checksum: checksum(m) });
    }
  }
  return out;
}

export interface SeedModule {
  module: string;
  seeds: readonly { id: string }[];
  applySeeds: (
    client: unknown,
    context: { clubId?: string; environment: string },
    selected?: readonly never[],
  ) => Promise<void>;
}

/** Modules that ship database/seeds/index.ts (today: Academy). */
export async function loadSeedModules(): Promise<SeedModule[]> {
  const found: SeedModule[] = [];
  for (const d of readdirSync(FEATURES, { withFileTypes: true })) {
    const file = path.join(FEATURES, d.name, "database", "seeds", "index.ts");
    if (d.isDirectory() && existsSync(file)) {
      const mod = await import(pathToFileURL(file).href);
      if (mod.seeds && mod.applySeeds) {
        found.push({
          module: d.name,
          seeds: mod.seeds,
          applySeeds: mod.applySeeds,
        });
      }
    }
  }
  return found;
}
