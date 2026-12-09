/**
 * Seed definitions. Seeds insert reference/configuration data
 * only - never fake players, guardian accounts or credentials
 * outside explicit development/test contexts.
 * Each seed is a list of parameterised statements applied by
 * the seed runner after migrations.
 */
export interface SeedContext {
  /** Target club for club-scoped sample data (dev/test only). */
  clubId?: string;
  environment: string;
}

export interface SeedStatement {
  text: string;
  params?: unknown[];
}

export interface Seed {
  id: string;
  name: string;
  /** Seeds that must run first. */
  dependsOn?: string[];
  statements:
    | SeedStatement[]
    | ((ctx: SeedContext) => SeedStatement[]);
}
