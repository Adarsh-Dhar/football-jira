/**
 * Shared database types for the dependency-engine module.
 *
 * The driver and connection pool are owned by the Academy
 * module (see modules/index.ts: a single Postgres pool is
 * registered through academy's configureDatabase()). This
 * module reuses that SqlClient surface so repositories and
 * services stay driver-neutral and unit-testable with fakes.
 */

/** Canonical table names used across migrations and repositories. */
export const DEPENDENCY_ENGINE_TABLES = {
  eventTypes: "dep_event_types",
  dependencyRules: "dep_dependency_rules",
  dependencies: "dep_dependencies",
  occurrences: "dep_occurrences",
  auditLogs: "dep_audit_logs",
  eventOutbox: "dep_event_outbox",
} as const;

export type DependencyEngineTableName =
  (typeof DEPENDENCY_ENGINE_TABLES)[keyof typeof DEPENDENCY_ENGINE_TABLES];

/** Placeholder row shape until generated types land. */
export type Row = Record<string, unknown>;

export interface QueryResult<TRow = Row> {
  rows: TRow[];
  rowCount: number;
}

/** Minimal query surface every supported driver must provide. */
export interface SqlClient {
  query<TRow = Row>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<TRow>>;
}
