// Shared club-operations services.
//
// Departments must not invent their own task lists, calendars,
// notification inboxes, document registers or audit trails. These
// services are the single implementation over the shared_*
// platform tables (migration 010); modules call them with the
// request's clubId and record (source_module, source_ref) so a
// shared row always points back at the domain record that owns it.
import type { SqlClient } from "../eligibility/sql-client.ts";
import { hasPermission } from "../permissions/matcher.ts";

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

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

  /**
   * Club membership lives in platform_forge_user_access: an active
   * row for (club_ref, internal_user_id) means the user may hold
   * club work. Task assignees must be members so work is never
   * assigned to someone who cannot see it.
   */
  private async assertClubMember(
    clubId: string,
    userId: string,
  ): Promise<void> {
    if (!UUID_RE.test(userId)) {
      throw new SharedOpsError("Assignee id is not a valid user id", 400);
    }
    const r = await this.db.query<{ "?column?": number }>(
      `SELECT 1 AS "?column?"
         FROM platform_forge_user_access
        WHERE club_ref = $1 AND internal_user_id = $2 AND is_active
        LIMIT 1`,
      [clubId, userId],
    );
    if (r.rows.length === 0) {
      throw new SharedOpsError(
        "Assignee is not an active member of this club",
        400,
      );
    }
  }

  /** Active club members that tasks can be assigned to. */
  async listMembers(
    clubId: string,
  ): Promise<{ userId: string; accountId: string | null; roles: string[] }[]> {
    const r = await this.db.query<{
      user_id: string;
      atlassian_account_id: string | null;
      roles: string[] | null;
    }>(
      `SELECT DISTINCT ON (internal_user_id)
              internal_user_id AS user_id,
              atlassian_account_id,
              roles
         FROM platform_forge_user_access
        WHERE club_ref = $1 AND is_active
        ORDER BY internal_user_id, updated_at DESC`,
      [clubId],
    );
    return r.rows.map((row) => ({
      userId: String(row.user_id),
      accountId: row.atlassian_account_id ?? null,
      roles: row.roles ?? [],
    }));
  }

  /**
   * Overdue escalation sweep: every unfinished task whose due date
   * has passed is escalated once - priority lifted to at least
   * 'high', overdue_escalated_at stamped, and the assignee (or the
   * creator when unassigned) notified. Called by the shared relay
   * tick; idempotent via the escalation marker.
   */
  async escalateOverdue(clubId: string): Promise<number> {
    const overdue = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_tasks
        WHERE club_id = $1
          AND status IN ('open', 'in_progress', 'blocked')
          AND due_on IS NOT NULL
          AND due_on < CURRENT_DATE
          AND overdue_escalated_at IS NULL`,
      [clubId],
    );
    let escalated = 0;
    for (const row of overdue.rows) {
      const task = toTask(row);
      await this.db.query(
        `UPDATE shared_tasks
            SET priority = CASE WHEN priority IN ('low', 'normal')
                                THEN 'high' ELSE priority END,
                overdue_escalated_at = now(),
                updated_at = now()
          WHERE club_id = $1 AND id = $2`,
        [clubId, task.id],
      );
      const recipient =
        task.assigneeUserId ??
        (row.created_by_user_id as string | null) ??
        null;
      if (recipient) {
        await this.db.query(
          `INSERT INTO shared_notifications
             (club_id, recipient_user_id, type, title, body, link,
              channel, delivered_at, source_module, source_ref)
           VALUES ($1,$2,'task.overdue',$3,$4,$5,'in_app',now(),
                   'shared-tasks',$6)`,
          [
            clubId,
            recipient,
            `Task overdue: ${task.title}`,
            `Was due ${task.dueOn}`,
            `/ops/tasks/${task.id}`,
            task.id,
          ],
        );
      }
      escalated += 1;
    }
    return escalated;
  }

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
    if (input.assigneeUserId) {
      await this.assertClubMember(clubId, input.assigneeUserId);
    }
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
           overdue_escalated_at = CASE
             WHEN $10::boolean THEN NULL ELSE overdue_escalated_at END,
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
        fields.dueOn !== undefined,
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
    if (assigneeUserId) {
      await this.assertClubMember(clubId, assigneeUserId);
    }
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
  /**
   * True when this row is one occurrence of a recurring series.
   * `id` always refers to the series/event row - edits and
   * cancellation apply to the whole series.
   */
  recurring?: boolean;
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

  /**
   * Events overlapping [from, to). Recurring series are expanded
   * into their occurrences inside the window (capped per series)
   * so the calendar shows every session, not just the series head.
   * `filter.eventType`/`filter.sourceModule` narrow the result.
   */
  async listBetween(
    clubId: string,
    from: string,
    to: string,
    filter: { eventType?: string; sourceModule?: string } = {},
  ): Promise<SharedCalendarEvent[]> {
    const conditions = [
      "club_id = $1",
      "starts_at < $3::timestamptz",
      "(ends_at IS NULL OR ends_at > $2::timestamptz OR recurrence_rule IS NOT NULL)",
      "status <> 'cancelled'",
    ];
    const params: unknown[] = [clubId, from, to];
    if (filter.eventType) {
      params.push(filter.eventType);
      conditions.push(`event_type = $${params.length}`);
    }
    if (filter.sourceModule) {
      params.push(filter.sourceModule);
      conditions.push(`source_module = $${params.length}`);
    }
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_calendar_events
       WHERE ${conditions.join(" AND ")}
       ORDER BY starts_at`,
      params,
    );
    const fromMs = Date.parse(from);
    const toMs = Date.parse(to);
    const out: SharedCalendarEvent[] = [];
    for (const row of r.rows) {
      const event = toCalendarEvent(row);
      if (!event.recurrenceRule) {
        out.push(event);
        continue;
      }
      for (const occurrence of this.expandRecurrence(event, fromMs, toMs)) {
        out.push(occurrence);
      }
    }
    out.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
    return out;
  }

  /**
   * Expand a recurring event into occurrences overlapping
   * [fromMs, toMs). Supports the accepted RRULE subset
   * (FREQ=DAILY|WEEKLY;INTERVAL=n). Capped at 200 occurrences per
   * series per query to bound result size.
   */
  private expandRecurrence(
    event: SharedCalendarEvent,
    fromMs: number,
    toMs: number,
  ): SharedCalendarEvent[] {
    const rule = event.recurrenceRule!.toUpperCase();
    const freq = rule.includes("FREQ=WEEKLY") ? 7 : 1;
    const intervalMatch = /INTERVAL=(\d+)/.exec(rule);
    const interval = intervalMatch ? Number(intervalMatch[1]) : 1;
    const stepDays = freq * interval;
    const durationMs = event.endsAt
      ? Date.parse(event.endsAt) - Date.parse(event.startsAt)
      : 0;

    const occurrences: SharedCalendarEvent[] = [];
    let cursor = Date.parse(event.startsAt);
    // Series that started long ago still produce occurrences inside
    // the window; jump forward instead of iterating from the head.
    if (cursor + stepDays * 86400_000 < fromMs) {
      const steps = Math.floor((fromMs - cursor) / (stepDays * 86400_000));
      cursor += steps * stepDays * 86400_000;
    }
    for (let i = 0; i < 200 && cursor < toMs; i += 1) {
      const start = new Date(cursor);
      const end = durationMs > 0 ? new Date(cursor + durationMs) : null;
      // An occurrence overlaps the window when it starts before `to`
      // and (has no end or ends after `from`).
      if (cursor < toMs && (end === null || end.getTime() > fromMs)) {
        occurrences.push({
          ...event,
          startsAt: start.toISOString(),
          endsAt: end ? end.toISOString() : null,
          recurring: true,
        });
      }
      cursor += stepDays * 86400_000;
    }
    return occurrences;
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
  /**
   * Optional write path. When absent, upload endpoints report 503
   * while register/download keep working for externally-stored keys.
   */
  putObject?(input: {
    key: string;
    body: Buffer;
    contentType: string;
  }): Promise<void>;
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
  /** Family root id; null on pre-migration rows means "self". */
  rootDocumentId?: string | null;
  metadata: Record<string, unknown> | null;
  createdAt?: string | null;
  updatedAt?: string | null;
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
    rootDocumentId: (row.root_document_id as string) ?? null,
    metadata: (row.metadata as Record<string, unknown>) ?? null,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export const DOCUMENT_CLASSIFICATIONS = [
  "public",
  "internal",
  "confidential",
  "restricted",
] as const;
export type DocumentClassification = (typeof DOCUMENT_CLASSIFICATIONS)[number];

function assertClassification(value: string | undefined): void {
  if (
    value !== undefined &&
    !DOCUMENT_CLASSIFICATIONS.includes(value as DocumentClassification)
  ) {
    throw new SharedOpsError(
      `Unknown document classification: ${value}`,
      400,
    );
  }
}

/**
 * Classification -> read permission. "public" and "internal"
 * documents are visible to anyone holding the base
 * shared.documents.read grant; "confidential" and "restricted"
 * documents need the matching elevated grant.
 */
export const DOCUMENT_CLASSIFICATION_PERMISSIONS: Record<
  DocumentClassification,
  string
> = {
  public: "shared.documents.read",
  internal: "shared.documents.read",
  confidential: "shared.documents.confidential.read",
  restricted: "shared.documents.restricted.read",
};

/**
 * Sensitive document categories -> read permission. A document in
 * one of these categories needs the category grant IN ADDITION to
 * whatever its classification requires, so e.g. a "confidential"
 * HR file is not readable by a holder of only the generic
 * confidential grant.
 */
export const DOCUMENT_CATEGORY_PERMISSIONS: Record<string, string> = {
  medical: "shared.documents.medical.read",
  financial: "shared.documents.financial.read",
  legal: "shared.documents.legal.read",
  employment: "shared.documents.employment.read",
  hr: "shared.documents.hr.read",
  safeguarding: "shared.documents.safeguarding.read",
};

/** Permission needed to CHANGE a document's classification. */
export const DOCUMENT_CLASSIFICATION_MANAGE_PERMISSION =
  "shared.documents.classification.manage";

function documentPermissionNeeded(
  doc: { classification: string; category?: string | null },
): string[] {
  const needed: string[] = [];
  const classification =
    DOCUMENT_CLASSIFICATION_PERMISSIONS[
      doc.classification as DocumentClassification
    ] ?? "shared.documents.restricted.read";
  needed.push(classification);
  const category = doc.category?.trim().toLowerCase();
  const categoryPermission = category
    ? DOCUMENT_CATEGORY_PERMISSIONS[category]
    : undefined;
  if (categoryPermission) {
    needed.push(categoryPermission);
  }
  return needed;
}

/**
 * Field-level access check for a single document. Every permission
 * the document's classification and category demand must be held
 * (wildcards and "*" are honoured by the shared matcher). Returns
 * false for unknown classifications - fail closed.
 */
export function canAccessDocument(
  doc: { classification: string; category?: string | null },
  permissions: readonly string[] | null | undefined,
): boolean {
  if (
    !DOCUMENT_CLASSIFICATIONS.includes(
      doc.classification as DocumentClassification,
    )
  ) {
    return false;
  }
  // Imported lazily at module top would be circular-free; matcher
  // is a leaf module so a static import is safe.
  return documentPermissionNeeded(doc).every((required) =>
    hasPermission(permissions, required),
  );
}

/**
 * Manual registration accepts a caller-supplied storage key, so the
 * key must live under this club's own prefix - otherwise a member
 * of club A could register (and later download) an object stored
 * for club B.
 */
function assertStorageKeyOwnership(clubId: string, storageKey: string): void {
  const prefix = `clubs/${clubId}/`;
  if (
    typeof storageKey !== "string" ||
    storageKey.length === 0 ||
    storageKey.includes("..") ||
    !storageKey.startsWith(prefix)
  ) {
    throw new SharedOpsError(
      "storageKey must reference an object owned by this club",
      400,
    );
  }
}

/** Filesystem-safe object key segment from a user-supplied name. */
function safeFileName(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
  return cleaned || "file";
}

export class SharedDocumentService {
  constructor(
    private readonly db: SqlClient,
    private readonly storage?: SharedDocumentStorage,
  ) {}

  /**
   * Store bytes through the configured storage port and register
   * the document row atomically enough for club ops: the object is
   * written first, then the register row points at its key. A
   * failed register leaves an orphan object (acceptable; storage
   * lifecycle policies reap unreferenced keys).
   */
  async upload(
    clubId: string,
    input: {
      title: string;
      category?: string;
      classification?: string;
      fileName: string;
      contentType?: string;
      body: Uint8Array;
      uploadedByUserId?: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<SharedDocument> {
    const put = this.storage?.putObject;
    if (!put) {
      throw new SharedOpsError("Document upload is not configured", 503);
    }
    assertClassification(input.classification);
    const contentType = input.contentType || "application/octet-stream";
    const key = `clubs/${clubId}/documents/${crypto.randomUUID()}/${safeFileName(input.fileName)}`;
    await put.call(this.storage, {
      key,
      body: Buffer.from(input.body),
      contentType,
    });
    return this.register(clubId, {
      title: input.title,
      category: input.category,
      classification: input.classification,
      storageKey: key,
      contentType,
      sizeBytes: input.body.byteLength,
      uploadedByUserId: input.uploadedByUserId,
      metadata: input.metadata,
    });
  }

  /** Upload a new version of an existing document. */
  async uploadVersion(
    clubId: string,
    documentId: string,
    input: {
      fileName: string;
      contentType?: string;
      body: Uint8Array;
      uploadedByUserId?: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<SharedDocument | null> {
    const put = this.storage?.putObject;
    if (!put) {
      throw new SharedOpsError("Document upload is not configured", 503);
    }
    const parent = await this.findHead(clubId, documentId);
    if (!parent) return null;
    const contentType = input.contentType || parent.contentType || "application/octet-stream";
    const key = `clubs/${clubId}/documents/${crypto.randomUUID()}/${safeFileName(input.fileName)}`;
    await put.call(this.storage, {
      key,
      body: Buffer.from(input.body),
      contentType,
    });
    return this.createVersion(clubId, parent.id, {
      storageKey: key,
      contentType,
      sizeBytes: input.body.byteLength,
      uploadedByUserId: input.uploadedByUserId,
      metadata: input.metadata,
    });
  }

  /**
   * Register view: only the head (latest) version of each document
   * family. Superseded versions stay reachable through
   * listVersions and direct download by id.
   */
  async list(
    clubId: string,
    filter: { category?: string; classification?: string } = {},
  ): Promise<SharedDocument[]> {
    const params: unknown[] = [clubId];
    const conditions = [
      "d.club_id = $1",
      // Head = no other row in the same club points at it as parent.
      "NOT EXISTS (SELECT 1 FROM shared_documents c" +
        " WHERE c.club_id = d.club_id" +
        " AND c.parent_document_id = d.id)",
    ];
    if (filter.category) {
      params.push(filter.category);
      conditions.push(`d.category = $${params.length}`);
    }
    if (filter.classification) {
      params.push(filter.classification);
      conditions.push(`d.classification = $${params.length}`);
    }
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT d.* FROM shared_documents d
       WHERE ${conditions.join(" AND ")}
       ORDER BY d.created_at DESC`,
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
   * Resolve any version row to the current head of its family
   * (highest version number). Returns null when the document does
   * not exist in this club.
   */
  private async findHead(
    clubId: string,
    documentId: string,
  ): Promise<(SharedDocument & { storageKey: string }) | null> {
    const doc = await this.findWithKey(clubId, documentId);
    if (!doc) return null;
    const root = doc.rootDocumentId ?? doc.id;
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_documents
       WHERE club_id = $1
         AND COALESCE(root_document_id, id) = $2
       ORDER BY version DESC
       LIMIT 1`,
      [clubId, root],
    );
    const row = r.rows[0];
    if (!row) return doc;
    return { ...toSharedDocument(row), storageKey: String(row.storage_key) };
  }

  /**
   * Full version history of a document family, oldest first.
   * Accepts any version id; resolves to the family root.
   */
  async listVersions(
    clubId: string,
    documentId: string,
  ): Promise<SharedDocument[]> {
    const doc = await this.get(clubId, documentId);
    if (!doc) return [];
    const root = doc.rootDocumentId ?? doc.id;
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_documents
       WHERE club_id = $1
         AND COALESCE(root_document_id, id) = $2
       ORDER BY version ASC`,
      [clubId, root],
    );
    return r.rows.map(toSharedDocument);
  }

  /**
   * Update register metadata on the head version of a family:
   * title, category and classification controls. Storage fields
   * are immutable - content changes go through createVersion.
   */
  async update(
    clubId: string,
    documentId: string,
    fields: {
      title?: string;
      category?: string | null;
      classification?: string;
    },
  ): Promise<SharedDocument | null> {
    assertClassification(fields.classification);
    const head = await this.findHead(clubId, documentId);
    if (!head) return null;
    const r = await this.db.query<Record<string, unknown>>(
      `UPDATE shared_documents
       SET title = COALESCE($3, title),
           category = CASE WHEN $4::boolean THEN $5 ELSE category END,
           classification = COALESCE($6, classification),
           updated_at = now()
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      [
        clubId,
        head.id,
        fields.title ?? null,
        fields.category !== undefined,
        fields.category ?? null,
        fields.classification ?? null,
      ],
    );
    return r.rows[0] ? toSharedDocument(r.rows[0]) : null;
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
    assertClassification(input.classification);
    assertStorageKeyOwnership(clubId, input.storageKey);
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
    assertStorageKeyOwnership(clubId, input.storageKey);
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_documents
         (club_id, title, category, storage_key, content_type,
          size_bytes, classification, uploaded_by_user_id, metadata,
          version, parent_document_id, root_document_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12)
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
        parent.rootDocumentId ?? parent.id,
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
