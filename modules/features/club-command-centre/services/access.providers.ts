import { getDatabaseClient } from "../database/index.ts";
import { configureAuditWriter } from "../middleware/audit-access.ts";
import { createDatabaseAuditWriter } from "../repositories/audit.repository.ts";

/**
 * Wires the module's data-backed providers. Currently this
 * is the audit writer that persists middleware audit records
 * into cmd_audit_logs.
 *
 * Call once at application startup after the shared database
 * pool is configured (configureDatabase in modules/index.ts).
 */
export function configureClubCommandCentreAccess(): void {
  configureAuditWriter(
    createDatabaseAuditWriter(() => getDatabaseClient()),
  );
}
