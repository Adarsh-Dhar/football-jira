import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import { configureAuditWriter } from "../middleware/audit-access.ts";
import { createDatabaseAuditWriter } from "../repositories/audit.repository.ts";

/**
 * Wire module access providers at startup. Currently this
 * registers the database-backed audit writer so middleware
 * auditAccess/auditMutation records land in impact_audit_logs.
 */
export async function configureChangeImpactAccess(): Promise<void> {
  const db = await getDatabaseClient();
  configureAuditWriter(createDatabaseAuditWriter(db));
}
