// Approval back-write: when a shared approval is decided, project
// the outcome onto the domain record it was raised for.
//
// Domain modules request approvals through SharedApprovalService
// with sourceModule + sourceRef ("<entity>:<uuid>"). This consumer
// listens for shared.approval.approved / .rejected / .cancelled on
// the shared registry and performs the guarded status transition
// on the domain table. The UPDATE is fenced on the record still
// sitting in its awaiting-approval status, so a late or duplicate
// decision can never clobber a record that has since moved on
// (paid, completed, ...).
//
// Every applied decision also appends the module's own lifecycle
// event to that module's transactional outbox IN THE SAME
// transaction as the status update, so downstream consumers (audit
// handlers, shared projections, other modules) observe the domain
// outcome exactly once alongside the write.
//
// Cancellation is handled explicitly: where the domain has a
// withdrawable state the record returns to it (e.g. an expense
// report goes back to draft); otherwise the record legitimately
// stays in its awaiting-approval status so a fresh approval can be
// requested - but the cancellation is still published as a domain
// event rather than silently ignored.
//
// The shared_audit_events trail already captures the decision via
// the shared audit consumer; retries and dead-lettering are
// handled by the shared consumer dispatch policy.
import { randomUUID } from "node:crypto";
import type { SqlClient } from "../eligibility/sql-client.ts";
import type { SharedConsumerRegistry } from "../events/consumer.ts";
import type { DomainEventEnvelope } from "../events/envelope.ts";

interface BackwriteTarget {
  table: string;
  /** Statuses from which the decision may transition the record. */
  from: readonly string[];
  approved: string;
  rejected: string;
  /**
   * Status a cancelled approval returns the record to, when the
   * domain model has a genuine "withdrawn" state. Undefined means
   * the awaiting status is already the correct resting state.
   */
  cancelled?: string;
  /** Module transactional outbox table receiving the domain event. */
  outbox: string;
  /** Event-name prefix used for the generic ".updated" fallback. */
  eventPrefix: string;
  approvedEvent: string;
  rejectedEvent: string;
}

/**
 * sourceModule:entity -> domain write target. Table and outbox
 * names are static literals (never user input); sourceRef is
 * validated as "<entity>:<uuid>" before use.
 */
const TARGETS: Record<string, BackwriteTarget> = {
  // finance-budgets-club-expenditure (fin_*)
  "finance:purchase_request": {
    table: "fin_purchase_requests",
    from: ["submitted"],
    approved: "approved",
    rejected: "rejected",
    outbox: "fin_event_outbox",
    eventPrefix: "fin.purchase_requests",
    approvedEvent: "fin.purchase_requests.approved",
    rejectedEvent: "fin.purchase_requests.rejected",
  },
  "finance:expense_report": {
    table: "fin_expense_reports",
    from: ["submitted"],
    approved: "approved",
    rejected: "draft",
    cancelled: "draft",
    outbox: "fin_event_outbox",
    eventPrefix: "fin.expense_reports",
    approvedEvent: "fin.expense_reports.approved",
    rejectedEvent: "fin.expense_reports.draft",
  },
  "finance:invoice": {
    table: "fin_invoices",
    from: ["received"],
    approved: "approved",
    rejected: "disputed",
    outbox: "fin_event_outbox",
    eventPrefix: "fin.invoices",
    approvedEvent: "fin.invoices.approved",
    rejectedEvent: "fin.invoices.disputed",
  },
  "finance:budget": {
    table: "fin_budgets",
    from: ["draft"],
    approved: "approved",
    rejected: "draft",
    outbox: "fin_event_outbox",
    eventPrefix: "fin.budgets",
    approvedEvent: "fin.budgets.approved",
    rejectedEvent: "fin.budgets.draft",
  },
  // contracts-transfers-registration (ctr_*)
  "contracts:contract": {
    table: "ctr_contracts",
    from: ["draft"],
    approved: "approved",
    rejected: "draft",
    outbox: "ctr_event_outbox",
    eventPrefix: "ctr.contract",
    approvedEvent: "ctr.contract.approved",
    rejectedEvent: "ctr.contract.updated",
  },
  "contracts:transfer": {
    table: "ctr_transfers",
    from: ["negotiating"],
    approved: "approved",
    rejected: "cancelled",
    outbox: "ctr_event_outbox",
    eventPrefix: "ctr.transfer",
    approvedEvent: "ctr.transfer.approved",
    rejectedEvent: "ctr.transfer.cancelled",
  },
  // player-discipline-fines-behaviour-management (disc_*)
  "discipline:sanction": {
    table: "disc_sanctions",
    from: ["proposed"],
    approved: "approved",
    rejected: "waived",
    outbox: "disc_event_outbox",
    eventPrefix: "disc.sanctions",
    approvedEvent: "disc.sanctions.approved",
    rejectedEvent: "disc.sanctions.waived",
  },
  "discipline:exemption": {
    table: "disc_exemptions",
    from: ["requested"],
    approved: "approved",
    rejected: "rejected",
    outbox: "disc_event_outbox",
    eventPrefix: "disc.exemptions",
    approvedEvent: "disc.exemptions.approved",
    rejectedEvent: "disc.exemptions.rejected",
  },
  "discipline:appeal": {
    table: "disc_appeals",
    from: ["submitted", "under_review"],
    approved: "overturned",
    rejected: "upheld",
    outbox: "disc_event_outbox",
    eventPrefix: "disc.appeals",
    approvedEvent: "disc.appeals.overturned",
    rejectedEvent: "disc.appeals.upheld",
  },
  "discipline:policy": {
    table: "disc_policies",
    from: ["draft"],
    approved: "active",
    rejected: "draft",
    outbox: "disc_event_outbox",
    eventPrefix: "disc.policies",
    approvedEvent: "disc.policies.active",
    rejectedEvent: "disc.policies.draft",
  },
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SOURCE_REF_RE = /^([a-z_]+):([0-9a-f-]{36})$/i;

type BackwriteDecision = "approved" | "rejected" | "cancelled";

function decisionOf(event: DomainEventEnvelope): BackwriteDecision | null {
  if (event.eventName === "shared.approval.approved") return "approved";
  if (event.eventName === "shared.approval.rejected") return "rejected";
  if (event.eventName === "shared.approval.cancelled") return "cancelled";
  return null;
}

function statusFor(
  target: BackwriteTarget,
  decision: BackwriteDecision,
): string | null {
  if (decision === "approved") return target.approved;
  if (decision === "rejected") return target.rejected;
  // Cancellation only rewrites the record when the domain has a
  // withdrawable resting state; otherwise null = leave unchanged.
  return target.cancelled ?? null;
}

function eventNameFor(
  target: BackwriteTarget,
  decision: BackwriteDecision,
): string {
  if (decision === "approved") return target.approvedEvent;
  if (decision === "rejected") return target.rejectedEvent;
  // No catalogued "cancelled" event exists for these entities; the
  // generic updated event carries approvalCancelled in its payload.
  return `${target.eventPrefix}.updated`;
}

/**
 * Append the domain lifecycle event to the module's own outbox so
 * its relay distributes the decision to module handlers and the
 * shared projections. Written on the caller's client, so it commits
 * atomically with the status update.
 */
async function appendDomainEvent(
  db: SqlClient,
  target: BackwriteTarget,
  event: DomainEventEnvelope,
  entityId: string,
  entityName: string,
  decision: BackwriteDecision,
  record: Record<string, unknown>,
): Promise<void> {
  const occurredAt = new Date().toISOString();
  const domainEvent = {
    eventId: randomUUID(),
    eventName: eventNameFor(target, decision),
    eventVersion: 1,
    occurredAt,
    clubId: event.clubId,
    aggregateType: entityName,
    aggregateId: entityId,
    actorId: event.actorId,
    correlationId: event.correlationId ?? event.eventId,
    causationId: event.eventId,
    payload: {
      ...record,
      approvalDecision: decision,
      approvalCancelled: decision === "cancelled",
    },
  };
  await db.query(
    `INSERT INTO ${target.outbox}
       (club_id, event_type, payload)
     VALUES ($1, $2, $3::jsonb)`,
    [event.clubId, domainEvent.eventName, JSON.stringify(domainEvent)],
  );
}

async function backwrite(
  db: SqlClient,
  event: DomainEventEnvelope,
): Promise<void> {
  const decision = decisionOf(event);
  if (!decision) return;
  const payload = (event.payload ?? {}) as Record<string, unknown>;
  const sourceModule = typeof payload.sourceModule === "string"
    ? payload.sourceModule
    : null;
  const sourceRef = typeof payload.sourceRef === "string"
    ? payload.sourceRef
    : null;
  if (!sourceModule || !sourceRef) return;

  const match = SOURCE_REF_RE.exec(sourceRef);
  if (!match) return;
  const target = TARGETS[`${sourceModule}:${match[1]}`];
  if (!target) return;
  const entityId = match[2]!;
  const entityName = match[1]!;
  if (!UUID_RE.test(entityId)) return;

  const next = statusFor(target, decision);

  if (next !== null) {
    // Guarded transition: only fires while the record still waits
    // on this approval. RETURNING gives us the row for the event.
    const updated = await db.query<Record<string, unknown>>(
      `UPDATE ${target.table}
          SET status = $3, updated_at = now()
        WHERE club_id = $1 AND id = $2
          AND status = ANY($4::text[])
        RETURNING *`,
      [event.clubId, entityId, next, target.from],
    );
    const row = updated.rows[0];
    if (row) {
      await appendDomainEvent(
        db, target, event, entityId, entityName, decision, row,
      );
    }
    return;
  }

  // Cancellation without a status rewrite: the record stays in its
  // awaiting-approval status (it can be re-submitted for approval),
  // but the outcome is still published so the domain module and
  // shared projections observe it.
  if (decision === "cancelled") {
    const found = await db.query<Record<string, unknown>>(
      `SELECT * FROM ${target.table}
        WHERE club_id = $1 AND id = $2`,
      [event.clubId, entityId],
    );
    const row = found.rows[0];
    if (row) {
      await appendDomainEvent(
        db, target, event, entityId, entityName, decision, row,
      );
    }
  }
}

/**
 * Register the back-write consumer on the shared registry. The
 * handler is idempotent: the guarded UPDATE is a no-op when the
 * record already left its awaiting-approval status, and the outbox
 * event is only appended when the transition actually applied (or,
 * for cancellations, when the source record still exists).
 */
export function registerApprovalBackwriteConsumers(
  registry: SharedConsumerRegistry,
  db: SqlClient,
): void {
  registry.register({
    id: "shared:approval-backwrite",
    pattern: "shared.approval.",
    handler: (event) => backwrite(db, event),
  });
}
