// Shared club-operations services.
//
// Departments must not invent their own task lists, calendars,
// notification inboxes, document registers or audit trails. These
// services are the single implementation over the shared_*
// platform tables (migration 010); modules call them with the
// request's clubId and record (source_module, source_ref) so a
// shared row always points back at the domain record that owns it.
import type { SqlClient } from "../eligibility/sql-client.ts";

export type TaskStatus =
  | "open"
  | "in_progress"
  | "blocked"
  | "completed"
  | "cancelled";
export type TaskPriority = "low" | "normal" | "high" | "urgent";

export interface SharedTask {
  id: string;
  clubId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeUserId: string | null;
  dueOn: string | null;
  dependsOn: string[];
  sourceModule: string | null;
  sourceRef: string | null;
  completedAt: string | null;
}

function iso(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  return v instanceof Date ? v.toISOString() : String(v);
}

function toTask(r: Record<string, unknown>): SharedTask {
  return {
    id: String(r.id),
    clubId: String(r.club_id),
    title: String(r.title),
    description: (r.description as string) ?? null,
    status: r.status as TaskStatus,
    priority: (r.priority as TaskPriority) ?? "normal",
    assigneeUserId: (r.assignee_user_id as string) ?? null,
    dueOn: iso(r.due_on)?.slice(0, 10) ?? null,
    dependsOn: (r.depends_on as string[]) ?? [],
    sourceModule: (r.source_module as string) ?? null,
    sourceRef: (r.source_ref as string) ?? null,
    completedAt: iso(r.completed_at),
  };
}

export class SharedTaskService {
  constructor(private readonly db: SqlClient) {}

  async list(
    clubId: string,
    filter: { status?: string; assigneeUserId?: string } = {},
  ): Promise<SharedTask[]> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];
    if (filter.status) {
      params.push(filter.status);
      conditions.push(`status = $${params.length}`);
    }
    if (filter.assigneeUserId) {
      params.push(filter.assigneeUserId);
      conditions.push(`assignee_user_id = $${params.length}`);
    }
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_tasks
       WHERE ${conditions.join(" AND ")}
       ORDER BY due_on NULLS LAST, created_at`,
      params,
    );
    return r.rows.map(toTask);
  }

  async create(
    clubId: string,
    input: {
      title: string;
      description?: string;
      priority?: TaskPriority;
      assigneeUserId?: string;
      dueOn?: string;
      dependsOn?: string[];
      sourceModule?: string;
      sourceRef?: string;
      createdByUserId?: string;
    },
  ): Promise<SharedTask> {
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_tasks
         (club_id, title, description, priority, assignee_user_id,
          due_on, depends_on, source_module, source_ref,
          created_by_user_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [
        clubId,
        input.title,
        input.description ?? null,
        input.priority ?? "normal",
        input.assigneeUserId ?? null,
        input.dueOn ?? null,
        input.dependsOn ?? [],
        input.sourceModule ?? null,
        input.sourceRef ?? null,
        input.createdByUserId ?? null,
      ],
    );
    return toTask(r.rows[0]!);
  }

  /** Status transition; completing stamps completed_at. */
  async setStatus(
    clubId: string,
    taskId: string,
    status: TaskStatus,
  ): Promise<SharedTask | null> {
    const r = await this.db.query<Record<string, unknown>>(
      `UPDATE shared_tasks
       SET status = $3,
           completed_at = CASE WHEN $3 = 'completed' THEN now() ELSE NULL END,
           updated_at = now()
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      [clubId, taskId, status],
    );
    return r.rows[0] ? toTask(r.rows[0]) : null;
  }
}

export interface SharedCalendarEvent {
  id: string;
  title: string;
  eventType: string;
  startsAt: string;
  endsAt: string | null;
  allDay: boolean;
  location: string | null;
  sourceModule: string | null;
  sourceRef: string | null;
  status: string;
}

function toCalendarEvent(r: Record<string, unknown>): SharedCalendarEvent {
  return {
    id: String(r.id),
    title: String(r.title),
    eventType: String(r.event_type),
    startsAt: iso(r.starts_at)!,
    endsAt: iso(r.ends_at),
    allDay: Boolean(r.all_day),
    location: (r.location as string) ?? null,
    sourceModule: (r.source_module as string) ?? null,
    sourceRef: (r.source_ref as string) ?? null,
    status: String(r.status),
  };
}

export class SharedCalendarService {
  constructor(private readonly db: SqlClient) {}

  /** Events overlapping [from, to). */
  async listBetween(
    clubId: string,
    from: string,
    to: string,
  ): Promise<SharedCalendarEvent[]> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_calendar_events
       WHERE club_id = $1
         AND starts_at < $3::timestamptz
         AND (ends_at IS NULL OR ends_at > $2::timestamptz)
         AND status <> 'cancelled'
       ORDER BY starts_at`,
      [clubId, from, to],
    );
    return r.rows.map(toCalendarEvent);
  }

  async create(
    clubId: string,
    input: {
      title: string;
      eventType: string;
      startsAt: string;
      endsAt?: string;
      allDay?: boolean;
      location?: string;
      sourceModule?: string;
      sourceRef?: string;
    },
  ): Promise<SharedCalendarEvent> {
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_calendar_events
         (club_id, title, event_type, starts_at, ends_at, all_day,
          location, source_module, source_ref)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [
        clubId,
        input.title,
        input.eventType,
        input.startsAt,
        input.endsAt ?? null,
        input.allDay ?? false,
        input.location ?? null,
        input.sourceModule ?? null,
        input.sourceRef ?? null,
      ],
    );
    return toCalendarEvent(r.rows[0]!);
  }
}

export interface SharedNotification {
  id: string;
  recipientUserId: string | null;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  sourceModule: string | null;
}

function toNotification(r: Record<string, unknown>): SharedNotification {
  return {
    id: String(r.id),
    recipientUserId: (r.recipient_user_id as string) ?? null,
    type: String(r.type),
    title: String(r.title),
    body: (r.body as string) ?? null,
    link: (r.link as string) ?? null,
    readAt: iso(r.read_at),
    sourceModule: (r.source_module as string) ?? null,
  };
}

export class SharedNotificationService {
  constructor(private readonly db: SqlClient) {}

  /** Inbox for a user: their direct notifications plus club-wide ones. */
  async inbox(
    clubId: string,
    userId: string,
    limit = 50,
  ): Promise<SharedNotification[]> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_notifications
       WHERE club_id = $1
         AND (recipient_user_id = $2 OR recipient_user_id IS NULL)
       ORDER BY created_at DESC
       LIMIT $3`,
      [clubId, userId, limit],
    );
    return r.rows.map(toNotification);
  }

  async notify(
    clubId: string,
    input: {
      recipientUserId?: string;
      type: string;
      title: string;
      body?: string;
      link?: string;
      sourceModule?: string;
      sourceRef?: string;
    },
  ): Promise<SharedNotification> {
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_notifications
         (club_id, recipient_user_id, type, title, body, link,
          source_module, source_ref)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [
        clubId,
        input.recipientUserId ?? null,
        input.type,
        input.title,
        input.body ?? null,
        input.link ?? null,
        input.sourceModule ?? null,
        input.sourceRef ?? null,
      ],
    );
    return toNotification(r.rows[0]!);
  }

  async markRead(clubId: string, id: string): Promise<void> {
    await this.db.query(
      `UPDATE shared_notifications SET read_at = now()
       WHERE club_id = $1 AND id = $2 AND read_at IS NULL`,
      [clubId, id],
    );
  }
}

export interface SharedDocument {
  id: string;
  title: string;
  category: string | null;
  storageKey: string;
  contentType: string | null;
  sizeBytes: number | null;
  classification: string;
  metadata: Record<string, unknown> | null;
}

export class SharedDocumentService {
  constructor(private readonly db: SqlClient) {}

  async list(
    clubId: string,
    filter: { category?: string } = {},
  ): Promise<SharedDocument[]> {
    const params: unknown[] = [clubId];
    let where = "club_id = $1";
    if (filter.category) {
      params.push(filter.category);
      where += ` AND category = $${params.length}`;
    }
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_documents WHERE ${where}
       ORDER BY created_at DESC`,
      params,
    );
    return r.rows.map((row) => ({
      id: String(row.id),
      title: String(row.title),
      category: (row.category as string) ?? null,
      storageKey: String(row.storage_key),
      contentType: (row.content_type as string) ?? null,
      sizeBytes: row.size_bytes === null ? null : Number(row.size_bytes),
      classification: String(row.classification),
      metadata: (row.metadata as Record<string, unknown>) ?? null,
    }));
  }

  async register(
    clubId: string,
    input: {
      title: string;
      category?: string;
      storageKey: string;
      contentType?: string;
      sizeBytes?: number;
      classification?: string;
      uploadedByUserId?: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<SharedDocument> {
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_documents
         (club_id, title, category, storage_key, content_type,
          size_bytes, classification, uploaded_by_user_id, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)
       RETURNING *`,
      [
        clubId,
        input.title,
        input.category ?? null,
        input.storageKey,
        input.contentType ?? null,
        input.sizeBytes ?? null,
        input.classification ?? "internal",
        input.uploadedByUserId ?? null,
        input.metadata ? JSON.stringify(input.metadata) : null,
      ],
    );
    const row = r.rows[0]!;
    return {
      id: String(row.id),
      title: String(row.title),
      category: (row.category as string) ?? null,
      storageKey: String(row.storage_key),
      contentType: (row.content_type as string) ?? null,
      sizeBytes: row.size_bytes === null ? null : Number(row.size_bytes),
      classification: String(row.classification),
      metadata: (row.metadata as Record<string, unknown>) ?? null,
    };
  }
}

/** Canonical audit writer for cross-module administrative actions. */
export class SharedAuditService {
  constructor(private readonly db: SqlClient) {}

  async record(input: {
    clubId: string;
    actorUserId?: string;
    action: string;
    resourceType: string;
    resourceId?: string;
    metadata?: Record<string, unknown>;
    correlationId?: string;
  }): Promise<void> {
    await this.db.query(
      `INSERT INTO shared_audit_events
         (club_id, actor_user_id, action, resource_type, resource_id,
          metadata, correlation_id)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7)`,
      [
        input.clubId,
        input.actorUserId ?? null,
        input.action,
        input.resourceType,
        input.resourceId ?? null,
        input.metadata ? JSON.stringify(input.metadata) : null,
        input.correlationId ?? null,
      ],
    );
  }
}
