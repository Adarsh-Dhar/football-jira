import {
  getDatabaseClient,
} from "../database/index.ts";
import { configureAuditWriter } from "../middleware/audit-access.ts";
import { createDatabaseAuditWriter } from "../repositories/audit.repository.ts";

/**
 * Wires the module's data-backed providers. The dependency
 * engine has no player/guardian/consent scoping - only the
 * audit writer is needed so auditMutation/auditAccess persist
 * into dep_audit_logs.
 *
 * Club membership and permission checks remain claim-based
 * (configureClubAccess / configureAuthorization defaults)
 * because the identity provider owns role mapping.
 *
 * Called once from the module entry point; the client is
 * resolved lazily per request so this is safe to invoke
 * before configureDatabase() has run.
 */
export function configureDependencyEngineAccess(): void {
  configureAuditWriter(
    createDatabaseAuditWriter(() => getDatabaseClient()),
  );
}
