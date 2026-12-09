export {
  ACADEMY_TABLES,
} from "./database.types.ts";
export type {
  AcademyTableName,
  Row,
  QueryResult,
  SqlClient,
} from "./database.types.ts";

export { DatabaseClient } from "./database.client.ts";

export {
  configureDatabase,
  getDatabaseClient,
  checkDatabaseReadiness,
  closeDatabase,
} from "./database.connection.ts";
export type { DatabaseConnectionFactory } from "./database.connection.ts";

export {
  withTransaction,
  isTransactional,
} from "./database.transaction.ts";
export type { TransactionalClient } from "./database.transaction.ts";

export { migrations } from "./migrations/index.ts";
export type { Migration } from "./migrations/index.ts";

export { applySeeds, seeds } from "./seeds/index.ts";
export type {
  Seed,
  SeedContext,
  SeedStatement,
} from "./seeds/index.ts";
