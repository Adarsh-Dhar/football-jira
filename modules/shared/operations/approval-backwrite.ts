// Approval back-write: when a shared approval is decided, project
// the outcome onto the domain record it was raised for.
//
// Domain modules request approvals through SharedApprovalService
// with sourceModule + sourceRef ("<entity>:<uuid>"). This consumer
// listens for shared.approval.approved / .rejected on the shared
// registry and performs the guarded status transition on the
// domain table. The UPDATE is fenced on the record still sitting
// in its awaiting-approval status, so a late or duplicate decision
// can never clobber a record that has since moved on (paid,
// completed, ...).
//
// The shared_audit_events trail already captures the decision via
// the shared audit consumer; domain modules keep their own event
// outboxes for their native approve/reject endpoints.
import type { SqlClient } from "../eligibility/sql-client.ts";
import type { SharedConsumerRegistry } from "../events/consumer.ts";
import type { DomainEventEnvelope } from "../events/envelope.ts";

interface BackwriteTarget {
  table: string;
  /** Statuses from which the decision may transition the record. */
  from: readonly string[];
  approved: string;
  rejected: string;
}

/**
 * sourceModule:entity -> domain write target. Table names are
 * static literals (never user input); sourceRef is validated as
 * "<entity>:<uuid>" before use.
 */
const TARGETS: Record<string, BackwriteTarget> = {
  // finance-budgets-club-expenditure (fin_*)
  "finance:purchase_request": {
    table: "fin_purchase_requests",
    from: ["submitted"],
    approved: "approved",
    rejected: "rejected",
  },
  "finance:expense_report": {
    table: "fin_expense_reports",
    from: ["submitted"],
    approved: "approved",
    rejected: "draft",
  },
  "finance:invoice": {
    table: "fin_invoices",
    from: ["received"],
    approved: "approved",
    rejected: "disputed",
  },
  "finance:budget": {
    table: "fin_budgets",
    from: ["draft"],
    approved: "approved",
    rejected: "draft",
  },
  // contracts-transfers-registration (ctr_*)
  "contracts:contract": {
    table: "ctr_contracts",
    from: ["draft"],
    approved: "approved",
    rejected: "draft",
  },
  "contracts:transfer": {
    table: "ctr_transfers",
    from: ["negotiating"],
    approved: "approved",
    rejected: "cancelled",
  },
  // player-discipline-fines-behaviour-management (disc_*)
  "discipline:sanction": {
    table: "disc_sanctions",
    from: ["proposed"],
    approved: "approved",
    rejected: "waived",
  },
  "discipline:exemption": {
    table: "disc_exemptions",
    from: ["requested"],
    approved: "approved",
    rejected: "rejected",
  },
  "discipline:appeal": {
    table: "disc_appeals",
    from: ["submitted", "under_review"],
    approved: "overturned",
    rejected: "upheld",
  },
  "discipline:policy": {
    table: "disc_policies",
    from: ["draft"],
    approved: "active",
    rejected: "draft",
  },
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SOURCE_REF_RE = /^([a-z_]+):([0-9a-f-]{36})$/i;

function decisionOf(event: DomainEventEnvelope): "approved" | "rejected" | null {
  if (event.eventName === "shared.approval.approved") return "approved";
  if (event.eventName === "shared.approval.rejected") return "rejected";
  return null;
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
  if (!UUID_RE.test(entityId)) return;

  const next = decision === "approved" ? target.approved : target.rejected;
  await db.query(
    `UPDATE ${target.table}
        SET status = $3, updated_at = now()
      WHERE club_id = $1 AND id = $2
        AND status = ANY($4::text[])`,
    [event.clubId, entityId, next, target.from],
  );
}

/**
 * Register the back-write consumer on the shared registry. The
 * handler is idempotent: the guarded UPDATE is a no-op when the
 * record already left its awaiting-approval status.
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
