import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import { configureAuditWriter } from "../middleware/audit-access.ts";
import { createDatabaseAuditWriter } from "../repositories/audit.repository.ts";

/**
 * Wires the module's data-backed access providers:
 * the audit writer that persists middleware audit records
 * into injury_audit_logs. Call once at application startup
 * after the shared database is configured (the same
 * configureDatabase() hook the academy module uses).
 *
 * Club membership and permission checks remain claim-based
 * (requireClubContext / requirePermission) because the
 * identity provider owns role mapping. Restricted clinical
 * resources are gated by the injury.restricted.* permission
 * prefix declared in policies/permissions.ts.
 */
export function configureInjuryManagementAccess(): void {
  configureAuditWriter(
    createDatabaseAuditWriter(() => getDatabaseClient()),
  );
}
