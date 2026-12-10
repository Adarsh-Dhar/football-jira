import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import type { Seed, SeedContext, SeedStatement } from "./seed.types.ts";

import { seed as departmentStatuses } from "./department-statuses.seed.ts";
import { seed as memberStatuses } from "./member-statuses.seed.ts";
import { seed as memberRoleTitles } from "./member-role-titles.seed.ts";
import { seed as objectiveStatuses } from "./objective-statuses.seed.ts";
import { seed as requestStatuses } from "./cross-department-request-statuses.seed.ts";

/** Reference seeds safe for every environment. */
export const seeds: readonly Seed[] = [
  departmentStatuses,
  memberStatuses,
  memberRoleTitles,
  objectiveStatuses,
  requestStatuses,
];

export type { Seed, SeedContext, SeedStatement } from "./seed.types.ts";

/**
 * Apply seeds in dependency order. Each statement runs inside
 * the caller's transaction when one is provided.
 */
export async function applySeeds(
  client: SqlClient,
  context: SeedContext,
  selected: readonly Seed[] = seeds,
): Promise<void> {
  const byId = new Map(selected.map((seed) => [seed.id, seed]));
  const applied = new Set<string>();

  const visit = async (seed: Seed): Promise<void> => {
    if (applied.has(seed.id)) {
      return;
    }

    for (const dependency of seed.dependsOn ?? []) {
      const dep = byId.get(dependency);
      if (dep) {
        await visit(dep);
      }
    }

    const statements =
      typeof seed.statements === "function"
        ? seed.statements(context)
        : seed.statements;

    for (const statement of statements) {
      await client.query(statement.text, statement.params);
    }

    applied.add(seed.id);
  };

  for (const seed of selected) {
    await visit(seed);
  }
}
