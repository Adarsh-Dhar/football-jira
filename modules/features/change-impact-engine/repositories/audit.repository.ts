import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import type { AuditRecord } from "../middleware/audit-access.ts";
import { databaseError } from "../errors/index.ts";

export interface ImpactAuditLogRow {
  id: string;
  club_id: string;
  actor_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  metadata: unknown;
  created_at: string | Date;
}

/**
 * Persist middleware audit records into impact_audit_logs.
 * Registered via configureAuditWriter at startup.
 */
export async function insertAuditRecord(
  db: SqlClient,
  record: AuditRecord,
): Promise<void> {
  if (!record.clubId) {
    return;
  }
  const result = await db.query<{ id: string }>(
    `INSERT INTO impact_audit_logs
       (club_id, actor_id, action, resource_type,
        resource_id, metadata)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)
     RETURNING id`,
    [
      record.clubId ?? null,
      record.actorId ?? null,
      record.action,
      record.resourceType,
      record.resourceId ?? null,
      JSON.stringify({
        outcome: record.outcome,
        requestId: record.requestId,
        occurredAt: record.occurredAt,
        ...(record.metadata ?? {}),
      }),
    ],
  );

  if (!result.rows[0]) {
    throw databaseError("Failed to write audit record");
  }
}

export function createDatabaseAuditWriter(db: SqlClient) {
  return async (record: AuditRecord): Promise<void> => {
    await insertAuditRecord(db, record);
  };
}
