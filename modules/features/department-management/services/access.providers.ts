import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import { configureAuditWriter } from "../middleware/audit-access.ts";
import { createDatabaseAuditWriter } from "../repositories/audit.repository.ts";

/**
 * Wires the module's data-backed access providers.
 * Call once at application startup after the shared
 * database connection factory and token verifier are
 * registered.
 *
 * Club membership and permission checks remain claim-based
 * (configureClubAccess / configureAuthorization) because the
 * identity provider owns role mapping.
 */
export function configureDepartmentManagementAccess(): void {
  const db = () => getDatabaseClient();

  configureAuditWriter(createDatabaseAuditWriter(db));
}
