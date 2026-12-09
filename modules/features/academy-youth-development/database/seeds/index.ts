import type { SqlClient } from "../database.types.ts";
import type { Seed, SeedContext } from "./seed.types.ts";

import { seed as ageGroups } from "./age-groups.seed.ts";
import { seed as teamCategories } from "./team-categories.seed.ts";
import { seed as registrationStatuses } from "./registration-statuses.seed.ts";
import { seed as assessmentCategories } from "./assessment-categories.seed.ts";
import { seed as developmentGoalCategories } from "./development-goal-categories.seed.ts";
import { seed as attendanceStatuses } from "./attendance-statuses.seed.ts";
import { seed as eventTypes } from "./event-types.seed.ts";
import { seed as development } from "./development.seed.ts";
import { seed as testAccounts } from "./test-accounts.seed.ts";

/** Reference seeds safe for every environment. */
export const seeds: readonly Seed[] = [
  ageGroups,
  teamCategories,
  registrationStatuses,
  assessmentCategories,
  developmentGoalCategories,
  attendanceStatuses,
  eventTypes,
  development,
  testAccounts,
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
