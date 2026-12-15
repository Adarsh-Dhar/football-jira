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

/**
 * Task lifecycle. completed/cancelled are terminal for forward
 * progress but may be reopened to "open" (e.g. a cancelled matchday
 * task is reinstated when the fixture is rearranged).
 */
export const TASK_STATUS_TRANSITIONS: Record<TaskStatus, readonly TaskStatus[]> = {
  open: ["in_progress", "blocked", "completed", "cancelled"],
  in_progress: ["open", "blocked", "completed", "cancelled"],
  blocked: ["open", "in_progress", "cancelled"],
  completed: ["open"],
  cancelled: ["open"],
};

export const TASK_STATUSES: readonly TaskStatus[] = [
  "open",
  "in_progress",
  "blocked",
  "completed",
  "cancelled",
];

export class SharedOpsError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "SharedOpsError";
  }
}

export function invalidTransition(from: string, to: string): SharedOpsError {
  return new SharedOpsError(
    `Invalid task status transition: ${from} -> ${to}`,
    409,
  );
}

/** Statuses that still count as "unfinished" for dependency checks. */
const UNFINISHED: readonly TaskStatus[] = ["open", "in_progress", "blocked"];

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

  async get(clubId: string, taskId: string): Promise<SharedTask | null> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_tasks WHERE club_id = $1 AND id = $2`,
      [clubId, taskId],
    );
    return r.rows[0] ? toTask(r.rows[0]) : null;
  }

  /**
   * Validate a depends_on list: every id must be an existing task
   * in the same club, must not include the task itself, and must
   * not create a dependency cycle.
   */
  private async assertValidDependencies(
    clubId: string,
    taskId: string | null,
    dependsOn: string[],
  ): Promise<void> {
    if (dependsOn.length === 0) return;
    if (new Set(dependsOn).size !== dependsOn.length) {
      throw new SharedOpsError("Duplicate dependency ids", 400);
    }
    if (taskId && dependsOn.includes(taskId)) {
      throw new SharedOpsError("A task cannot depend on itself", 400);
    }
    const r = await this.db.query<{ id: string; depends_on: string[] }>(
      `SELECT id, depends_on FROM shared_tasks
       WHERE club_id = $1 AND id = ANY($2::uuid[])`,
      [clubId, dependsOn],
    );
    const found = new Set(r.rows.map((row) => String(row.id)));
    for (const dep of dependsOn) {
      if (!found.has(dep)) {
        throw new SharedOpsError(
          `Dependency task ${dep} does not exist in this club`,
          400,
        );
      }
    }
    // Cycle check: walk the dependency graph upward from each
    // dependency; reaching taskId means the new edge closes a loop.
    if (!taskId) return;
    const seen = new Set<string>([taskId]);
    const stack = [...dependsOn];
    const all = await this.db.query<{ id: string; depends_on: string[] }>(
      `SELECT id, depends_on FROM shared_tasks WHERE club_id = $1`,
      [clubId],
    );
    const depsOf = new Map(all.rows.map((row) => [String(row.id), row.depends_on ?? []]));
    while (stack.length > 0) {
      const current = stack.pop()!;
      if (seen.has(current)) {
        throw new SharedOpsError(
          "Dependency list would create a cycle",
          400,
        );
      }
      seen.add(current);
      for (const next of depsOf.get(current) ?? []) {
        stack.push(next);
      }
    }
  }

  /**
   * Completing a task requires every task it depends on to be
   * finished (completed or cancelled) first.
   */
  private async assertDependenciesFinished(
    clubId: string,
    task: SharedTask,
  ): Promise<void> {
    if (task.dependsOn.length === 0) return;
    const r = await this.db.query<{ id: string; title: string; status: string }>(
      `SELECT id, title, status FROM shared_tasks
       WHERE club_id = $1 AND id = ANY($2::uuid[])`,
      [clubId, task.dependsOn],
    );
    const unfinished = r.rows.filter((row) =>
      UNFINISHED.includes(row.status as TaskStatus),
    );
    if (unfinished.length > 0) {
      throw new SharedOpsError(
        `Cannot complete task: unfinished dependencies (${unfinished
          .map((u) => u.title)
          .join(", ")})`,
        409,
      );
    }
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
    const dependsOn = input.dependsOn ?? [];
    await this.assertValidDependencies(clubId, null, dependsOn);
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

  /** Edit task fields (title, description, priority, due date, dependencies). */
  async update(
    clubId: string,
    taskId: string,
    fields: {
      title?: string;
      description?: string | null;
      priority?: TaskPriority;
      dueOn?: string | null;
      dependsOn?: string[];
    },
  ): Promise<SharedTask | null> {
    const existing = await this.get(clubId, taskId);
    if (!existing) return null;
    if (fields.dependsOn !== undefined) {
      await this.assertValidDependencies(clubId, taskId, fields.dependsOn);
    }
    const r = await this.db.query<Record<string, unknown>>(
      `UPDATE shared_tasks
       SET title = COALESCE($3, title),
           description = CASE WHEN $4::boolean THEN $5 ELSE description END,
           priority = COALESCE($6, priority),
           due_on = CASE WHEN $7::boolean THEN $8::date ELSE due_on END,
           depends_on = COALESCE($9::uuid[], depends_on),
           updated_at = now()
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      [
        clubId,
        taskId,
        fields.title ?? null,
        fields.description !== undefined,
        fields.description ?? null,
        fields.priority ?? null,
        fields.dueOn !== undefined,
        fields.dueOn ?? null,
        fields.dependsOn ?? null,
      ],
    );
    return r.rows[0] ? toTask(r.rows[0]) : null;
  }

  /** Reassign a task (or clear the assignee with null). */
  async assign(
    clubId: string,
    taskId: string,
    assigneeUserId: string | null,
  ): Promise<SharedTask | null> {
    const r = await this.db.query<Record<string, unknown>>(
      `UPDATE shared_tasks
       SET assignee_user_id = $3, updated_at = now()
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      [clubId, taskId, assigneeUserId],
    );
    return r.rows[0] ? toTask(r.rows[0]) : null;
  }

  /** Status transition with lifecycle validation and dependency gating. */
  async setStatus(
    clubId: string,
    taskId: string,
    status: TaskStatus,
  ): Promise<SharedTask | null> {
    if (!TASK_STATUSES.includes(status)) {
      throw new SharedOpsError(`Unknown task status: ${status}`, 400);
    }
    const existing = await this.get(clubId, taskId);
    if (!existing) return null;
    if (!TASK_STATUS_TRANSITIONS[existing.status].includes(status)) {
      throw invalidTransition(existing.status, status);
    }
    if (status === "completed") {
      await this.assertDependenciesFinished(clubId, existing);
    }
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
  recurrenceRule: string | null;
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
    recurrenceRule: (r.recurrence_rule as string) ?? null,
    sourceModule: (r.source_module as string) ?? null,
    sourceRef: (r.source_ref as string) ?? null,
    status: String(r.status),
  };
}

/** Minimal RRULE subset we accept: FREQ=DAILY|WEEKLY;INTERVAL=n. */
const RECURRENCE_RE = /^FREQ=(DAILY|WEEKLY)(;INTERVAL=[1-9]\d*)?$/;

export function isValidRecurrenceRule(rule: string): boolean {
  return RECURRENCE_RE.test(rule.trim().toUpperCase());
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
      recurrenceRule?: string;
      sourceModule?: string;
      sourceRef?: string;
    },
  ): Promise<SharedCalendarEvent> {
    if (input.recurrenceRule && !isValidRecurrenceRule(input.recurrenceRule)) {
      throw new SharedOpsError(
        "Unsupported recurrence rule (allowed: FREQ=DAILY|WEEKLY;INTERVAL=n)",
        400,
      );
    }
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_calendar_events
         (club_id, title, event_type, starts_at, ends_at, all_day,
          location, recurrence_rule, source_module, source_ref)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [
        clubId,
        input.title,
        input.eventType,
        input.startsAt,
        input.endsAt ?? null,
        input.allDay ?? false,
        input.location ?? null,
        input.recurrenceRule ?? null,
        input.sourceModule ?? null,
        input.sourceRef ?? null,
      ],
    );
    return toCalendarEvent(r.rows[0]!);
  }

  async get(
    clubId: string,
    eventId: string,
  ): Promise<SharedCalendarEvent | null> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_calendar_events
       WHERE club_id = $1 AND id = $2`,
      [clubId, eventId],
    );
    return r.rows[0] ? toCalendarEvent(r.rows[0]) : null;
  }

  /** Edit a calendar entry. Cancelled entries cannot be edited. */
  async update(
    clubId: string,
    eventId: string,
    fields: {
      title?: string;
      eventType?: string;
      startsAt?: string;
      endsAt?: string | null;
      allDay?: boolean;
      location?: string | null;
      recurrenceRule?: string | null;
    },
  ): Promise<SharedCalendarEvent | null> {
    const existing = await this.get(clubId, eventId);
    if (!existing) return null;
    if (existing.status === "cancelled") {
      throw new SharedOpsError("Cannot edit a cancelled calendar event", 409);
    }
    if (
      fields.recurrenceRule != null &&
      fields.recurrenceRule !== "" &&
      !isValidRecurrenceRule(fields.recurrenceRule)
    ) {
      throw new SharedOpsError(
        "Unsupported recurrence rule (allowed: FREQ=DAILY|WEEKLY;INTERVAL=n)",
        400,
      );
    }
    const r = await this.db.query<Record<string, unknown>>(
      `UPDATE shared_calendar_events
       SET title = COALESCE($3, title),
           event_type = COALESCE($4, event_type),
           starts_at = COALESCE($5::timestamptz, starts_at),
           ends_at = CASE WHEN $6::boolean THEN $7::timestamptz ELSE ends_at END,
           all_day = COALESCE($8, all_day),
           location = CASE WHEN $9::boolean THEN $10 ELSE location END,
           recurrence_rule = CASE WHEN $11::boolean THEN $12 ELSE recurrence_rule END,
           updated_at = now()
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      [
        clubId,
        eventId,
        fields.title ?? null,
        fields.eventType ?? null,
        fields.startsAt ?? null,
        fields.endsAt !== undefined,
        fields.endsAt ?? null,
        fields.allDay ?? null,
        fields.location !== undefined,
        fields.location ?? null,
        fields.recurrenceRule !== undefined,
        fields.recurrenceRule ?? null,
      ],
    );
    return r.rows[0] ? toCalendarEvent(r.rows[0]) : null;
  }

  /** Cancel an entry; cancelled entries stay visible as cancelled. */
  async cancel(clubId: string, eventId: string): Promise<SharedCalendarEvent | null> {
    const r = await this.db.query<Record<string, unknown>>(
      `UPDATE shared_calendar_events
       SET status = 'cancelled', updated_at = now()
       WHERE club_id = $1 AND id = $2 AND status <> 'cancelled'
       RETURNING *`,
      [clubId, eventId],
    );
    if (r.rows[0]) return toCalendarEvent(r.rows[0]);
    return this.get(clubId, eventId);
  }
}

export interface SharedNotification {
  id: string;
  recipientUserId: string | null;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  channel: string;
  deliveredAt: string | null;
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
    channel: (r.channel as string) ?? "in_app",
    deliveredAt: iso(r.delivered_at),
    readAt: iso(r.read_at),
    sourceModule: (r.source_module as string) ?? null,
  };
}

export interface NotificationPreference {
  type: string;
  channel: string;
  enabled: boolean;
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
      channel?: string;
      sourceModule?: string;
      sourceRef?: string;
    },
  ): Promise<SharedNotification> {
    const channel = input.channel ?? "in_app";
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_notifications
         (club_id, recipient_user_id, type, title, body, link,
          channel, delivered_at, source_module, source_ref)
       VALUES ($1,$2,$3,$4,$5,$6,$7,
               CASE WHEN $7 = 'in_app' THEN now() ELSE NULL END,
               $8,$9)
       RETURNING *`,
      [
        clubId,
        input.recipientUserId ?? null,
        input.type,
        input.title,
        input.body ?? null,
        input.link ?? null,
        channel,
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

  async markAllRead(clubId: string, userId: string): Promise<number> {
    const r = await this.db.query<{ id: string }>(
      `UPDATE shared_notifications SET read_at = now()
       WHERE club_id = $1
         AND (recipient_user_id = $2 OR recipient_user_id IS NULL)
         AND read_at IS NULL
       RETURNING id`,
      [clubId, userId],
    );
    return r.rows.length;
  }

  /** A user's notification preferences (absent rows = defaults on). */
  async getPreferences(
    clubId: string,
    userId: string,
  ): Promise<NotificationPreference[]> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT type, channel, enabled FROM shared_notification_preferences
       WHERE club_id = $1 AND user_id = $2`,
      [clubId, userId],
    );
    return r.rows.map((row) => ({
      type: String(row.type),
      channel: String(row.channel),
      enabled: Boolean(row.enabled),
    }));
  }

  /** Upsert a (type, channel) preference for a user. */
  async setPreference(
    clubId: string,
    userId: string,
    input: { type: string; channel?: string; enabled: boolean },
  ): Promise<NotificationPreference> {
    const channel = input.channel ?? "in_app";
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_notification_preferences
         (club_id, user_id, type, channel, enabled)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (club_id, user_id, type, channel)
       DO UPDATE SET enabled = EXCLUDED.enabled, updated_at = now()
       RETURNING type, channel, enabled`,
      [clubId, userId, input.type, channel, input.enabled],
    );
    const row = r.rows[0]!;
    return {
      type: String(row.type),
      channel: String(row.channel),
      enabled: Boolean(row.enabled),
    };
  }

  /**
   * Whether a user wants a notification of this type/channel.
   * No preference row means enabled (default in_app on).
   */
  async isPreferred(
    clubId: string,
    userId: string,
    type: string,
    channel = "in_app",
  ): Promise<boolean> {
    const r = await this.db.query<{ enabled: boolean }>(
      `SELECT enabled FROM shared_notification_preferences
       WHERE club_id = $1 AND user_id = $2 AND type = $3 AND channel = $4`,
      [clubId, userId, type, channel],
    );
    return r.rows[0]?.enabled ?? true;
  }
}

/**
 * Storage port for document bytes. Implementations live outside
 * this module (e.g. the academy S3 client); the service only ever
 * sees this interface, so tests can inject a fake.
 */
export interface SharedDocumentStorage {
  createDownloadUrl(input: { key: string; expiresInSeconds?: number }): Promise<string>;
}

export interface SharedDocument {
  id: string;
  title: string;
  category: string | null;
  /** Internal only - never serialised to API responses. */
  storageKey?: string;
  contentType: string | null;
  sizeBytes: number | null;
  classification: string;
  version: number;
  parentDocumentId: string | null;
  metadata: Record<string, unknown> | null;
}

/** Public shape: everything except the raw storage key. */
function toSharedDocument(row: Record<string, unknown>): SharedDocument {
  return {
    id: String(row.id),
    title: String(row.title),
    category: (row.category as string) ?? null,
    contentType: (row.content_type as string) ?? null,
    sizeBytes: row.size_bytes === null ? null : Number(row.size_bytes),
    classification: String(row.classification),
    version: Number(row.version ?? 1),
    parentDocumentId: (row.parent_document_id as string) ?? null,
    metadata: (row.metadata as Record<string, unknown>) ?? null,
  };
}

export class SharedDocumentService {
  constructor(
    private readonly db: SqlClient,
    private readonly storage?: SharedDocumentStorage,
  ) {}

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
    return r.rows.map(toSharedDocument);
  }

  async get(clubId: string, documentId: string): Promise<SharedDocument | null> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_documents WHERE club_id = $1 AND id = $2`,
      [clubId, documentId],
    );
    return r.rows[0] ? toSharedDocument(r.rows[0]) : null;
  }

  /** Internal lookup including the storage key (download path only). */
  private async findWithKey(
    clubId: string,
    documentId: string,
  ): Promise<(SharedDocument & { storageKey: string }) | null> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_documents WHERE club_id = $1 AND id = $2`,
      [clubId, documentId],
    );
    const row = r.rows[0];
    if (!row) return null;
    return { ...toSharedDocument(row), storageKey: String(row.storage_key) };
  }

  /**
   * Short-lived download URL for a document. Requires a configured
   * storage provider; the raw storage key never leaves the service.
   */
  async createDownloadUrl(
    clubId: string,
    documentId: string,
    expiresInSeconds = 900,
  ): Promise<{ url: string; expiresInSeconds: number } | null> {
    if (!this.storage) return null;
    const doc = await this.findWithKey(clubId, documentId);
    if (!doc) return null;
    const url = await this.storage.createDownloadUrl({
      key: doc.storageKey,
      expiresInSeconds,
    });
    return { url, expiresInSeconds };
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
    return toSharedDocument(r.rows[0]!);
  }

  /**
   * Register a new version of an existing document: same logical
   * document, new storage object, version = parent + 1, linked via
   * parent_document_id. The parent row is left untouched so prior
   * versions remain downloadable.
   */
  async createVersion(
    clubId: string,
    documentId: string,
    input: {
      storageKey: string;
      contentType?: string;
      sizeBytes?: number;
      uploadedByUserId?: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<SharedDocument | null> {
    const parent = await this.findWithKey(clubId, documentId);
    if (!parent) return null;
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_documents
         (club_id, title, category, storage_key, content_type,
          size_bytes, classification, uploaded_by_user_id, metadata,
          version, parent_document_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11)
       RETURNING *`,
      [
        clubId,
        parent.title,
        parent.category,
        input.storageKey,
        input.contentType ?? parent.contentType,
        input.sizeBytes ?? null,
        parent.classification,
        input.uploadedByUserId ?? null,
        input.metadata ? JSON.stringify(input.metadata) : JSON.stringify(parent.metadata ?? {}),
        parent.version + 1,
        parent.id,
      ],
    );
    return toSharedDocument(r.rows[0]!);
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
