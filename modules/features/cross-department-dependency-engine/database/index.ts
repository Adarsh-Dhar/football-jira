/**
 * Database access for the dependency-engine module.
 *
 * The concrete pg pool is owned and configured by the Academy
 * module (modules/index.ts calls academy's configureDatabase()
 * once at startup). This module reuses that client so all
 * dep_* tables live in the same database and share the same
 * transaction semantics.
 */
export type {
  SqlClient,
  QueryResult,
  Row,
} from "../../academy-youth-development/database/database.types.ts";

export {
  getDatabaseClient,
  withTransaction,
  isTransactional,
} from "../../academy-youth-development/database/index.ts";

export { migrations } from "./migrations/index.ts";
export type { Migration } from "./migrations/index.ts";

export {
  DEPENDENCY_ENGINE_TABLES,
} from "./database.types.ts";
export type {
  DependencyEngineTableName,
} from "./database.types.ts";
