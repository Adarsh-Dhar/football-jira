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
  /** Policy template that produced this approval's steps, if any. */
  policyId: string | null;
  createdAt: string;
}

/** Per-approval step instance (shared_approval_steps, approval_id set). */
export interface ApprovalStep {
  id: string;
  clubId: string;
  approvalId: string;
  stepOrder: number;
  name: string;
  approverUserId: string | null;
  requiredApprovals: number;
  delegatedToUserId: string | null;
  status: "pending" | "approved" | "rejected" | "skipped";
  createdAt: string;
}

/** Append-only decision row (shared_approval_decisions). */
export interface ApprovalStepDecision {
  id: string;
  clubId: string;
  approvalId: string;
  stepId: string;
  decidedByUserId: string | null;
  decision: "approved" | "rejected";
  notes: string | null;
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
    policyId: (r.policy_id as string) ?? null,
    createdAt: iso(r.created_at)!,
  };
}

function toStep(r: Record<string, unknown>): ApprovalStep {
  return {
    id: String(r.id),
    clubId: String(r.club_id),
    approvalId: String(r.approval_id),
    stepOrder: Number(r.step_order),
    name: String(r.name),
    approverUserId: (r.approver_user_id as string) ?? null,
    requiredApprovals: Number(r.required_approvals ?? 1),
    delegatedToUserId: (r.delegated_to_user_id as string) ?? null,
    status: r.status as ApprovalStep["status"],
    createdAt: iso(r.created_at)!,
  };
}

function toStepDecision(r: Record<string, unknown>): ApprovalStepDecision {
  return {
    id: String(r.id),
    clubId: String(r.club_id),
    approvalId: String(r.approval_id),
    stepId: String(r.step_id),
    decidedByUserId: (r.decided_by_user_id as string) ?? null,
    decision: r.decision as "approved" | "rejected",
    notes: (r.notes as string) ?? null,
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
    // Resolve the matching policy BEFORE the insert so policy_id
    // lands on the row atomically; template steps are snapshotted
    // onto the approval immediately after.
    const policyId = await this.resolvePolicyId(
      clubId,
      input.sourceModule,
      input.payload,
    );
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_approvals
         (club_id, title, description, payload, source_module,
          source_ref, expires_at, requested_by_user_id, policy_id)
       VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8,$9)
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
        policyId,
      ],
    );
    const approval = toApproval(r.rows[0]!);
    approval.policyId = policyId;
    if (policyId) {
      await this.snapshotPolicySteps(approval, policyId);
    }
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
    stepId?: string,
  ): Promise<SharedApproval | null> {
    return this.decide(
      clubId, approvalId, "approved", decidedByUserId, notes, false, stepId,
    );
  }

  async reject(
    clubId: string,
    approvalId: string,
    decidedByUserId: string | undefined,
    notes?: string,
    stepId?: string,
  ): Promise<SharedApproval | null> {
    return this.decide(
      clubId, approvalId, "rejected", decidedByUserId, notes, false, stepId,
    );
  }

  /** Requester (or a manager) withdraws a pending approval. */
  async cancel(
    clubId: string,
    approvalId: string,
    actorUserId: string | undefined,
  ): Promise<SharedApproval | null> {
    return this.decide(clubId, approvalId, "cancelled", actorUserId, undefined, true);
  }

  /**
   * Pick the policy template for a request. Active policies for
   * the source_module whose min_amount threshold (when set) is met
   * by payload.amount; the highest threshold wins, unconditional
   * policies are the fallback.
   */
  private async resolvePolicyId(
    clubId: string,
    sourceModule: string | undefined,
    payload: Record<string, unknown> | undefined,
  ): Promise<string | null> {
    if (!sourceModule) return null;
    const amountRaw = payload?.amount;
    const amount = Number(amountRaw);
    const hasAmount = Number.isFinite(amount);

    // Candidate policies for this module; active flag, amount
    // threshold and precedence are resolved in JS so the query
    // stays a plain club+module equality lookup.
    const candidates = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_approval_policies
        WHERE club_id = $1 AND source_module = $2`,
      [clubId, sourceModule],
    );
    const eligible = candidates.rows
      .filter((p) => p.active === true || p.active === "true")
      .filter((p) => {
        if (p.min_amount === null || p.min_amount === undefined) {
          return true;
        }
        return hasAmount && amount >= Number(p.min_amount);
      })
      // Highest threshold wins; unconditional policies last.
      .sort(
        (a, b) =>
          Number(b.min_amount ?? -Infinity) -
          Number(a.min_amount ?? -Infinity),
      );
    return (eligible[0]?.id as string) ?? null;
  }

  /**
   * Copy a policy's template steps onto the approval as instance
   * rows, so later policy edits never mutate in-flight approvals.
   */
  private async snapshotPolicySteps(
    approval: SharedApproval,
    policyId: string,
  ): Promise<void> {
    const templates = (
      await this.db.query<Record<string, unknown>>(
        `SELECT * FROM shared_approval_steps
          WHERE club_id = $1 AND policy_id = $2`,
        [approval.clubId, policyId],
      )
    ).rows
      .filter(
        (s) => s.approval_id === null || s.approval_id === undefined,
      )
      .sort((a, b) => Number(a.step_order) - Number(b.step_order));
    if (templates.length === 0) return;

    for (const t of templates) {
      await this.db.query(
        `INSERT INTO shared_approval_steps
           (club_id, approval_id, step_order, name, approver_user_id,
            required_approvals)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [
          approval.clubId,
          approval.id,
          Number(t.step_order),
          String(t.name),
          (t.approver_user_id as string) ?? null,
          Number(t.required_approvals ?? 1),
        ],
      );
    }
  }

  // ------------------------------------------------- policies --

  /** List approval policy templates with their step definitions. */
  async listPolicies(clubId: string): Promise<
    Array<Record<string, unknown>>
  > {
    const policies = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_approval_policies
        WHERE club_id = $1 ORDER BY created_at`,
      [clubId],
    );
    const steps = (
      await this.db.query<Record<string, unknown>>(
        `SELECT * FROM shared_approval_steps
          WHERE club_id = $1`,
        [clubId],
      )
    ).rows.filter(
      (s) =>
        s.policy_id !== null &&
        s.policy_id !== undefined &&
        (s.approval_id === null || s.approval_id === undefined),
    );
    const byPolicy = new Map<string, Record<string, unknown>[]>();
    for (const s of steps) {
      const key = String(s.policy_id);
      const list = byPolicy.get(key) ?? [];
      list.push(s);
      byPolicy.set(key, list);
    }
    return policies.rows.map((p) => ({
      ...p,
      steps: (byPolicy.get(String(p.id)) ?? []).map((s) => ({
        id: s.id,
        stepOrder: Number(s.step_order),
        name: s.name,
        approverUserId: s.approver_user_id ?? null,
        requiredApprovals: Number(s.required_approvals ?? 1),
      })),
    }));
  }

  /**
   * Create an approval policy template. `steps` are stored as
   * template rows (approval_id NULL); matching approvals snapshot
   * them at request time.
   */
  async createPolicy(
    clubId: string,
    input: {
      name: string;
      sourceModule: string;
      minAmount?: number;
      active?: boolean;
      steps: Array<{
        stepOrder: number;
        name: string;
        approverUserId?: string;
        requiredApprovals?: number;
      }>;
    },
  ): Promise<Record<string, unknown>> {
    if (!input.name || !input.sourceModule) {
      throw new SharedOpsError("name and sourceModule are required", 400);
    }
    if (!Array.isArray(input.steps) || input.steps.length === 0) {
      throw new SharedOpsError("A policy needs at least one step", 400);
    }
    const r = await this.db.query<Record<string, unknown>>(
      `INSERT INTO shared_approval_policies
         (club_id, name, source_module, min_amount, active)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING *`,
      [
        clubId,
        input.name,
        input.sourceModule,
        input.minAmount ?? null,
        input.active ?? true,
      ],
    );
    const policy = r.rows[0]!;
    for (const s of input.steps) {
      if (!Number.isInteger(s.stepOrder) || s.stepOrder < 1) {
        throw new SharedOpsError("stepOrder must be a positive integer", 400);
      }
      if (!s.name) {
        throw new SharedOpsError("Every step needs a name", 400);
      }
      await this.db.query(
        `INSERT INTO shared_approval_steps
           (club_id, policy_id, step_order, name, approver_user_id,
            required_approvals)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [
          clubId,
          String(policy.id),
          s.stepOrder,
          s.name,
          s.approverUserId ?? null,
          Math.max(1, Math.floor(s.requiredApprovals ?? 1)),
        ],
      );
    }
    return policy;
  }

  /** Instance steps for an approval, in sequence order. */
  async listSteps(
    clubId: string,
    approvalId: string,
  ): Promise<ApprovalStep[]> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_approval_steps
        WHERE club_id = $1 AND approval_id = $2
        ORDER BY step_order, created_at`,
      [clubId, approvalId],
    );
    return r.rows.map(toStep);
  }

  /** Decision history for an approval's steps. */
  async listStepDecisions(
    clubId: string,
    approvalId: string,
  ): Promise<ApprovalStepDecision[]> {
    const r = await this.db.query<Record<string, unknown>>(
      `SELECT * FROM shared_approval_decisions
        WHERE club_id = $1 AND approval_id = $2
        ORDER BY created_at`,
      [clubId, approvalId],
    );
    return r.rows.map(toStepDecision);
  }

  /**
   * Delegate a pending step to another user. Only a still-pending
   * step on a pending approval can be delegated; the delegate gains
   * decision rights alongside (or instead of) the named approver.
   */
  async delegateStep(
    clubId: string,
    approvalId: string,
    stepId: string,
    delegateUserId: string,
    actorUserId: string | undefined,
  ): Promise<ApprovalStep | null> {
    const approval = await this.get(clubId, approvalId);
    if (!approval || approval.status !== "pending") return null;
    const r = await this.db.query<Record<string, unknown>>(
      `UPDATE shared_approval_steps
          SET delegated_to_user_id = $4, updated_at = now()
        WHERE club_id = $1 AND approval_id = $2 AND id = $3
          AND status = 'pending'
        RETURNING *`,
      [clubId, approvalId, stepId, delegateUserId],
    );
    const row = r.rows[0];
    if (!row) {
      throw new SharedOpsError("Step not found or already decided", 409);
    }
    await this.audit(
      clubId,
      actorUserId,
      "approval.step.delegated",
      approval,
    );
    return toStep(row);
  }

  private async decide(
    clubId: string,
    approvalId: string,
    target: ApprovalStatus,
    actorUserId: string | undefined,
    notes?: string,
    isCancel = false,
    stepId?: string,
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

    // Multi-stage approvals collect per-step decisions first; the
    // approval itself only finalises when the chain resolves.
    if (!isCancel && existing.status === "pending") {
      const steps = await this.listSteps(clubId, approvalId);
      if (steps.length > 0) {
        return this.decideStep(
          clubId, existing, steps,
          target as "approved" | "rejected",
          actorUserId, notes, stepId,
        );
      }
    }

    const approval = await this.finalizeDecision(
      clubId, existing, target, actorUserId, notes,
    );
    if (!approval) return null;

    // A cancelled multi-stage approval retires its pending steps so
    // the chain cannot be decided after the fact.
    if (isCancel) {
      await this.db.query(
        `UPDATE shared_approval_steps
            SET status = 'skipped', updated_at = now()
          WHERE club_id = $1 AND approval_id = $2
            AND status = 'pending'`,
        [clubId, approvalId],
      );
    }
    return approval;
  }

  /**
   * Record a decision against one step of a multi-stage approval.
   *
   * Sequencing: steps sharing a step_order form a parallel group;
   * a group is decidable only once every lower order is fully
   * approved. Within the decidable group an explicit stepId picks
   * the step; without one the decision applies only when the group
   * holds exactly one pending step.
   *
   * Quorum: a step reaches 'approved' once it collects
   * required_approvals 'approved' decisions; any 'rejected'
   * decision fails the step (and therefore the approval).
   */
  private async decideStep(
    clubId: string,
    approval: SharedApproval,
    steps: ApprovalStep[],
    target: "approved" | "rejected",
    actorUserId: string | undefined,
    notes: string | undefined,
    stepId: string | undefined,
  ): Promise<SharedApproval> {
    const decision = target === "approved" ? "approved" : "rejected";
    const pending = steps.filter((s) => s.status === "pending");
    if (pending.length === 0) {
      throw new SharedOpsError("All approval steps are already decided", 409);
    }
    const earliestOrder = Math.min(...pending.map((s) => s.stepOrder));
    const stage = pending.filter((s) => s.stepOrder === earliestOrder);

    let step: ApprovalStep;
    if (stepId) {
      const found = stage.find((s) => s.id === stepId);
      if (!found) {
        throw new SharedOpsError(
          "Step is not awaiting a decision at this stage",
          409,
        );
      }
      step = found;
    } else if (stage.length === 1) {
      step = stage[0]!;
    } else {
      throw new SharedOpsError(
        "This approval stage has multiple steps - stepId is required",
        400,
      );
    }

    // Step-level authorisation: a pinned approver (or their
    // delegate) decides; unpinned steps are open to any caller
    // already holding shared.approvals.decide.
    if (
      step.approverUserId &&
      actorUserId !== step.approverUserId &&
      actorUserId !== step.delegatedToUserId
    ) {
      throw new SharedOpsError(
        "This approval step is assigned to a different approver",
        403,
      );
    }

    // Append the decision first; the step status is recomputed
    // from the full decision set so quorum counts stay correct.
    // The INSERT only lands while the step is still pending, and
    // the (step, decider, decision) unique index makes a replayed
    // call a no-op instead of a duplicate vote.
    const inserted = await this.db.query<{ id: string }>(
      `INSERT INTO shared_approval_decisions
         (club_id, approval_id, step_id, decided_by_user_id,
          decision, notes)
       SELECT $1,$2,$3,$4,$5,$6
       WHERE EXISTS (
         SELECT 1 FROM shared_approval_steps s
          WHERE s.club_id = $1 AND s.id = $3 AND s.status = 'pending'
       )
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [
        clubId, approval.id, step.id,
        actorUserId ?? null, decision, notes ?? null,
      ],
    );
    if ((inserted.rows ?? []).length === 0) {
      throw new SharedOpsError("Step was already decided", 409);
    }

    const tally = await this.db.query<Record<string, unknown>>(
      `SELECT
         COUNT(*) FILTER (WHERE decision = 'approved') AS approved_count,
         COUNT(*) FILTER (WHERE decision = 'rejected') AS rejected_count
       FROM shared_approval_decisions
       WHERE club_id = $1 AND step_id = $2`,
      [clubId, step.id],
    );
    const approvedCount = Number(tally.rows[0]?.approved_count ?? 0);
    const rejectedCount = Number(tally.rows[0]?.rejected_count ?? 0);
    const nextStepStatus =
      rejectedCount > 0
        ? "rejected"
        : approvedCount >= step.requiredApprovals
          ? "approved"
          : "pending";

    const updatedStep = await this.db.query<Record<string, unknown>>(
      `UPDATE shared_approval_steps
          SET status = $4, updated_at = now()
        WHERE club_id = $1 AND id = $2 AND approval_id = $3
          AND status = 'pending'
        RETURNING *`,
      [clubId, step.id, approval.id, nextStepStatus],
    );
    if ((updatedStep.rows ?? []).length === 0) {
      // A concurrent decision resolved this step first. If it
      // reached the same status our vote still counted - re-read
      // and continue rather than reporting a spurious conflict.
      const current = await this.db.query<Record<string, unknown>>(
        `SELECT status FROM shared_approval_steps
          WHERE club_id = $1 AND id = $2`,
        [clubId, step.id],
      );
      if (current.rows[0]?.status !== nextStepStatus) {
        throw new SharedOpsError("Step was already decided", 409);
      }
    }

    const stepName = step.name;
    if (nextStepStatus === "rejected") {
      const final = await this.finalizeDecision(
        clubId,
        approval,
        "rejected",
        actorUserId,
        notes ?? `Step '${stepName}' rejected`,
      );
      return final ?? approval;
    }

    const allSteps = await this.listSteps(clubId, approval.id);
    if (allSteps.every((s) => s.status === "approved")) {
      const final = await this.finalizeDecision(
        clubId,
        approval,
        "approved",
        actorUserId,
        notes,
      );
      return final ?? approval;
    }

    // Still in progress: record the step decision on the shared
    // outbox so projections can track chain progress.
    const meta: DomainEventMeta = {
      clubId,
      aggregateType: "shared_approval",
      aggregateId: approval.id,
      actorId: actorUserId,
    };
    await appendOutboxEvent(
      this.db,
      "shared_event_outbox",
      SHARED_EVENT_NAMES.approval.stepDecided,
      {
        approvalId: approval.id,
        stepId: step.id,
        stepName,
        stepOrder: step.stepOrder,
        decision,
        stepStatus: nextStepStatus,
        sourceModule: approval.sourceModule,
        sourceRef: approval.sourceRef,
      },
      meta,
    );
    await this.audit(
      clubId,
      actorUserId,
      `approval.step.${decision}`,
      approval,
    );
    const fresh = await this.get(clubId, approval.id);
    return fresh ?? approval;
  }

  /**
   * Apply the terminal transition to the approval row itself and
   * publish the lifecycle event. Shared by single-stage decisions
   * and the final step of a multi-stage chain.
   */
  private async finalizeDecision(
    clubId: string,
    existing: SharedApproval,
    target: ApprovalStatus,
    actorUserId: string | undefined,
    notes?: string,
  ): Promise<SharedApproval | null> {
    const r = await this.db.query<Record<string, unknown>>(
      `UPDATE shared_approvals
       SET status = $3,
           decided_by_user_id = $4,
           decided_at = now(),
           decision_notes = COALESCE($5, decision_notes),
           updated_at = now()
       WHERE club_id = $1 AND id = $2 AND status = 'pending'
       RETURNING *`,
      [clubId, existing.id, target, actorUserId ?? null, notes ?? null],
    );
    const row = r.rows[0];
    if (!row) {
      // Lost a race with another decision - re-read and report.
      const current = await this.get(clubId, existing.id);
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
