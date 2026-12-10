/**
 * Database layer for club-command-centre.
 *
 * The driver and connection pool are shared with the rest of
 * the platform: SqlClient, getDatabaseClient, withTransaction
 * and configureDatabase are re-exported from the academy
 * database layer (the single configured Postgres pool - see
 * modules/index.ts). This module only adds its own migrations
 * and seeds on top.
 */
export type {
  Row,
  QueryResult,
  SqlClient,
} from "../../academy-youth-development/database/database.types.ts";

export { DatabaseClient } from "../../academy-youth-development/database/database.client.ts";

export {
  configureDatabase,
  getDatabaseClient,
  checkDatabaseReadiness,
  closeDatabase,
} from "../../academy-youth-development/database/database.connection.ts";
export type { DatabaseConnectionFactory } from "../../academy-youth-development/database/database.connection.ts";

export {
  withTransaction,
  isTransactional,
} from "../../academy-youth-development/database/database.transaction.ts";
export type { TransactionalClient } from "../../academy-youth-development/database/database.transaction.ts";

export { migrations } from "./migrations/index.ts";
export type { Migration } from "./migrations/index.ts";

export { applySeeds, seeds } from "./seeds/index.ts";
export type {
  Seed,
  SeedContext,
  SeedStatement,
} from "./seeds/index.ts";
