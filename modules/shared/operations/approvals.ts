// Shared club-wide approval engine.
//
// Financial, transfer, contract and disciplinary workflows must not
// each invent their own sign-off table: they request an approval
// here (carrying their domain reference in source_module/
// source_ref plus an optional payload snapshot), and authorised
// users decide it through this single lifecycle:
//
//   pending -> approved | rejected | cancelled
//
// Every transition writes a shared_audit_events row and notifies
// the requester, so the decision trail is club-wide and uniform.
import type { SqlClient } from "../eligibility/sql-client.ts";
import { appendOutboxEvent } from "../events/outbox.ts";
import type { DomainEventMeta } from "../events/envelope.ts";
import { SHARED_EVENT_NAMES } from "../events/shared-event-names.ts";
import { SharedOpsError } from "./services.ts";

export type ApprovalStatus = "pending" | "approved" | "rejected" | "cancelled";

export const APPROVAL_STATUS_TRANSITIONS: Record<
  ApprovalStatus,
  readonly ApprovalStatus[]
> = {
  pending: ["approved", "rejected", "cancelled"],
  approved: [],
  rejected: [],
  cancelled: [],
};

export const APPROVAL_STATUSES: readonly ApprovalStatus[] = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
];

export interface SharedApproval {
  id: string;
  clubId: string;
  title: string;
  description: string | null;
  status: ApprovalStatus;
  requestedByUserId: string | null;
  decidedByUserId: string | null;
  decidedAt: string | null;
  decisionNotes: string | null;
  payload: Record<string, unknown> | null;
  sourceModule: string | null;
  sourceRef: string | null;
  expiresAt: string | null;
  createdAt: string;
}

function iso(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  return v instanceof Date ? v.toISOString() : String(v);
}

function toApproval(r: Record<string, unknown>): SharedApproval {
  return {
    id: String(r.id),
    clubId: String(r.club_id),
    title: String(r.title),
    description: (r.description as string) ?? null,
    status: r.status as ApprovalStatus,
    requestedByUserId: (r.requested_by_user_id as string) ?? null,
    decidedByUserId: (r.decided_by_user_id as string) ?? null,
    decidedAt: iso(r.decided_at),
    decisionNotes: (r.decision_notes as string) ?? null,
    payload: (r.payload as Record<string, unknown>) ?? null,
    sourceModule: (r.source_module as string) ?? null,
    sourceRef: (r.source_ref as string) ?? null,
    expiresAt: iso(r.expires_at),
    createdAt: iso(r.created_at)!,
  };
}

const USER_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Convenience entry point for feature modules: raise a shared
 * approval for a domain record inside the caller's transaction.
 * `sourceRef` must be "<entity>:<uuid>" - the approval back-write
 * consumer parses it to find the record to update on decision.
 * Non-uuid requester ids (external account ids) are dropped rather
 * than failing the uuid column.
 */
export async function requestDomainApproval(
  db: SqlClient,
  input: {
    clubId: string;
    title: string;
    description?: string;
    payload?: Record<string, unknown>;
    sourceModule: string;
    sourceRef: string;
    requestedByUserId?: string;
  },
): Promise<SharedApproval> {
  return new SharedApprovalService(db).request(input.clubId, {
    title: input.title,
    description: input.description,
    payload: input.payload,
    sourceModule: input.sourceModule,
    sourceRef: input.sourceRef,
    requestedByUserId:
      input.requestedByUserId && USER_ID_RE.test(input.requestedByUserId)
        ? input.requestedByUserId
        : undefined,
  });
}

/**
 * Mark the pending shared approval raised for a domain record as
 * decided. Feature modules call this inside their own transition
 * transaction when they approve/reject a record directly, so the
 * shared approvals inbox never shows a stale pending request for
 * an already-decided record. Returns true when a pending approval
 * was resolved. No domain event is emitted - the back-write
 * consumer only acts on shared.approval.* events, so this cannot
 * loop back into the domain write.
 */
export async function resolveDomainApproval(
  db: SqlClient,
  input: {
    clubId: string;
    sourceModule: string;
    sourceRef: string;
    decision: "approved" | "rejected";
    actorUserId?: string;
    notes?: string;
  },
): Promise<boolean> {
  const actor =
    input.actorUserId && USER_ID_RE.test(input.actorUserId)
      ? input.actorUserId
      : null;
  const r = await db.query(
    `UPDATE shared_approvals
        SET status = $4,
            decided_by_user_id = $5,
            decided_at = now(),
            decision_notes = COALESCE($6, decision_notes),
            updated_at = now()
      WHERE club_id = $1 AND source_module = $2 AND source_ref = $3
        AND status = 'pending'
      RETURNING id`,
    [
      input.clubId,
      input.sourceModule,
      input.sourceRef,
      input.decision,
      actor,
      input.notes ?? null,
    ],
  );
  return r.rows.length > 0;
}

export class SharedApprovalService {
  constructor(private readonly db: SqlClient) {}

  async list(
    clubId: string,
    filter: { status?: string; sourceModule?: string } = {},
  ): Promise<SharedApproval[]> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];
    if (filter.status) {
      if (!APPROVAL_STATUSES.includes(filter.status as ApprovalStatus)) {
        throw new SharedOpsError(`Unknown approval status: ${filter.status}`, 400);
      }
      params.push(filter.status);
      conditions.push(`status = $${params.length}`);
    }
    if (filter.sourceModule) {
      params.push(filter.sourceModule);
      conditions.push(`source_module = $${params.length}`);
    }
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_approvals
       WHERE ${conditions.join(" AND ")}
       ORDER BY created_at DESC`,
      params,
    );
    return r.rows.map(toApproval);
  }

  async get(clubId: string, approvalId: string): Promise<SharedApproval | null> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_approvals WHERE club_id = $1 AND id = $2`,
      [clubId, approvalId],
    );
    return r.rows[0] ? toApproval(r.rows[0]) : null;
  }

  async request(
    clubId: string,
    input: {
      title: string;
      description?: string;
      payload?: Record<string, unknown>;
      sourceModule?: string;
      sourceRef?: string;
      expiresAt?: string;
      requestedByUserId?: string;
    },
  ): Promise<SharedApproval> {
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_approvals
         (club_id, title, description, payload, source_module,
          source_ref, expires_at, requested_by_user_id)
       VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8)
       RETURNING *`,
      [
        clubId,
        input.title,
        input.description ?? null,
        input.payload ? JSON.stringify(input.payload) : null,
        input.sourceModule ?? null,
        input.sourceRef ?? null,
        input.expiresAt ?? null,
        input.requestedByUserId ?? null,
      ],
    );
    const approval = toApproval(r.rows[0]!);
    await this.emit(
      approval,
      SHARED_EVENT_NAMES.approval.requested,
      { status: approval.status },
    );
    await this.audit(clubId, approval.requestedByUserId ?? undefined, "approval.requested", approval);
    await this.notifyRequester(clubId, approval, "approval.requested", `Approval requested: ${approval.title}`);
    return approval;
  }

  async approve(
    clubId: string,
    approvalId: string,
    decidedByUserId: string | undefined,
    notes?: string,
  ): Promise<SharedApproval | null> {
    return this.decide(clubId, approvalId, "approved", decidedByUserId, notes);
  }

  async reject(
    clubId: string,
    approvalId: string,
    decidedByUserId: string | undefined,
    notes?: string,
  ): Promise<SharedApproval | null> {
    return this.decide(clubId, approvalId, "rejected", decidedByUserId, notes);
  }

  /** Requester (or a manager) withdraws a pending approval. */
  async cancel(
    clubId: string,
    approvalId: string,
    actorUserId: string | undefined,
  ): Promise<SharedApproval | null> {
    return this.decide(clubId, approvalId, "cancelled", actorUserId, undefined, true);
  }

  private async decide(
    clubId: string,
    approvalId: string,
    target: ApprovalStatus,
    actorUserId: string | undefined,
    notes?: string,
    isCancel = false,
  ): Promise<SharedApproval | null> {
    const existing = await this.get(clubId, approvalId);
    if (!existing) return null;
    if (!APPROVAL_STATUS_TRANSITIONS[existing.status].includes(target)) {
      throw new SharedOpsError(
        `Cannot move approval from '${existing.status}' to '${target}'`,
        409,
      );
    }
    // Only the requester may cancel their own request.
    if (isCancel && existing.requestedByUserId && actorUserId &&
        existing.requestedByUserId !== actorUserId) {
      throw new SharedOpsError("Only the requester can cancel this approval", 403);
    }
    // Separation of duties: the requester cannot decide their own
    // approval. Requests without a recorded requester (system or
    // legacy rows) are exempt.
    if (!isCancel && existing.requestedByUserId && actorUserId &&
        existing.requestedByUserId === actorUserId) {
      throw new SharedOpsError(
        "The requester cannot decide their own approval",
        403,
      );
    }
    const r = await this.db.query<Record<string, unknown>>(
      `UPDATE shared_approvals
       SET status = $3,
           decided_by_user_id = $4,
           decided_at = now(),
           decision_notes = COALESCE($5, decision_notes),
           updated_at = now()
       WHERE club_id = $1 AND id = $2 AND status = 'pending'
       RETURNING *`,
      [clubId, approvalId, target, actorUserId ?? null, notes ?? null],
    );
    const row = r.rows[0];
    if (!row) {
      // Lost a race with another decision - re-read and report.
      const current = await this.get(clubId, approvalId);
      if (!current) return null;
      throw new SharedOpsError(
        `Approval was already decided as '${current.status}'`,
        409,
      );
    }
    const approval = toApproval(row);
    const eventName =
      target === "approved"
        ? SHARED_EVENT_NAMES.approval.approved
        : target === "rejected"
          ? SHARED_EVENT_NAMES.approval.rejected
          : SHARED_EVENT_NAMES.approval.cancelled;
    await this.emit(approval, eventName, {
      status: approval.status,
      decidedByUserId: approval.decidedByUserId,
      decisionNotes: approval.decisionNotes,
    });
    await this.audit(
      clubId,
      actorUserId,
      `approval.${target}`,
      approval,
    );
    await this.notifyRequester(
      clubId,
      approval,
      `approval.${target}`,
      `Approval ${target}: ${approval.title}`,
      actorUserId,
    );
    return approval;
  }

  /**
   * Publish the approval lifecycle onto the shared outbox so the
   * shared relay can fan the decision out to tasks, notifications
   * and the domain back-write consumers. Emitted on the caller's
   * client, so it commits atomically with the approval write.
   */
  private async emit(
    approval: SharedApproval,
    eventName: string,
    extra: Record<string, unknown>,
  ): Promise<void> {
    const meta: DomainEventMeta = {
      clubId: approval.clubId,
      aggregateType: "shared_approval",
      aggregateId: approval.id,
      actorId: approval.requestedByUserId ?? undefined,
    };
    await appendOutboxEvent(
      this.db,
      "shared_event_outbox",
      eventName,
      {
        approvalId: approval.id,
        title: approval.title,
        sourceModule: approval.sourceModule,
        sourceRef: approval.sourceRef,
        requestedByUserId: approval.requestedByUserId,
        ...extra,
      },
      meta,
    );
  }

  private async audit(
    clubId: string,
    actorUserId: string | undefined,
    action: string,
    approval: SharedApproval,
  ): Promise<void> {
    await this.db.query(
      `INSERT INTO shared_audit_events
         (club_id, actor_user_id, action, resource_type, resource_id,
          metadata)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
      [
        clubId,
        actorUserId ?? null,
        action,
        "shared_approval",
        approval.id,
        JSON.stringify({
          title: approval.title,
          status: approval.status,
          sourceModule: approval.sourceModule,
          sourceRef: approval.sourceRef,
        }),
      ],
    );
  }

  private async notifyRequester(
    clubId: string,
    approval: SharedApproval,
    type: string,
    title: string,
    excludeUserId?: string,
  ): Promise<void> {
    if (!approval.requestedByUserId) return;
    if (excludeUserId && approval.requestedByUserId === excludeUserId) return;
    await this.db.query(
      `INSERT INTO shared_notifications
         (club_id, recipient_user_id, type, title, body, link,
          channel, delivered_at, source_module, source_ref)
       VALUES ($1,$2,$3,$4,$5,$6,$7,
               CASE WHEN $7 = 'in_app' THEN now() ELSE NULL END,
               $8,$9)`,
      [
        clubId,
        approval.requestedByUserId,
        type,
        title,
        approval.decisionNotes ?? approval.description ?? null,
        `/approvals/${approval.id}`,
        "in_app",
        "shared-approvals",
        approval.id,
      ],
    );
  }
}
