import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import type { AuditRecord, AuditWriter } from "../middleware/audit-access.ts";
import { databaseError } from "../errors/index.ts";

/**
 * Persists audit records into recruit_audit_logs. Used both as
 * the module's configured AuditWriter and directly by the
 * event runtime. The table has no dedicated outcome /
 * request_id columns, so they are folded into metadata.
 */
export async function insertAuditRecord(
  db: SqlClient,
  record: AuditRecord,
): Promise<void> {
  await db.query(
    `INSERT INTO recruit_audit_logs
       (club_id, actor_id, action, resource_type,
        resource_id, metadata)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
    [
      record.clubId ?? null,
      record.actorId ?? null,
      record.action,
      record.resourceType,
      record.resourceId ?? null,
      JSON.stringify({
        ...(record.metadata ?? {}),
        outcome: record.outcome,
        requestId: record.requestId ?? null,
        occurredAt: record.occurredAt,
      }),
    ],
  );
}

/**
 * AuditWriter factory: resolves the shared database client
 * lazily so configureAuditWriter can be called before the
 * database connection factory is registered.
 */
export function createDatabaseAuditWriter(
  getClient: () => Promise<SqlClient>,
): AuditWriter {
  return async (record) => {
    try {
      const db = await getClient();
      await insertAuditRecord(db, record);
    } catch (error) {
      throw databaseError("Failed to persist audit record", error);
    }
  };
}
