import type {
  GovJobTaskHandler,
  GovJobTaskHandlerMap,
} from "./job-task-handlers.ts";
import type { JobExecutionContext } from "./job.types.ts";
import {
  jobDb,
  queryCount,
  queryRows,
  reportCount,
  reportFindings,
} from "./job-helpers.ts";

/**
 * Gov job handlers.
 *
 * Every registered task performs a real check against the
 * gov_* schema. "Review" jobs log the records they find;
 * the notification pipeline is a separate concern.
 * maintenance.outbox-dispatch drains gov_event_outbox
 * through the module event runtime.
 */

const BoardreportsStaleRecordReview: GovJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM gov_board_reports
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "board-reports.stale-record-review", rows);
};

const DecisionrightsRecordCount: GovJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM gov_decision_rights`,
  );
  reportCount(ctx, "decision-rights.record-count.weekly", count);
};

const DelegationsStaleRecordReview: GovJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM gov_delegations
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('expired')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "delegations.stale-record-review", rows);
};

const GovernancecalendarStaleRecordReview: GovJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM gov_governance_calendar
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('done')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "governance-calendar.stale-record-review", rows);
};

const OrgchangesRecordCount: GovJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM gov_org_changes`,
  );
  reportCount(ctx, "org-changes.record-count.weekly", count);
};

const OrganisationunitsStaleRecordReview: GovJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM gov_organisation_units
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('archived')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "organisation-units.stale-record-review", rows);
};

const PoliciesStaleRecordReview: GovJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM gov_policies
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "policies.stale-record-review", rows);
};

const RaciassignmentsRecordCount: GovJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM gov_raci_assignments`,
  );
  reportCount(ctx, "raci-assignments.record-count.weekly", count);
};

const RoleassignmentsStaleRecordReview: GovJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM gov_role_assignments
     WHERE updated_at < now() - interval '30 days'
       AND status NOT IN ('ended')
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "role-assignments.stale-record-review", rows);
};

const RolesStaleRecordReview: GovJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const rows = await queryRows(
    db,
    `SELECT id, club_id, updated_at FROM gov_roles
     WHERE updated_at < now() - interval '30 days'
     ORDER BY updated_at
     LIMIT 200`,
  );
  reportFindings(ctx, "roles.stale-record-review", rows);
};

const outboxBacklog: GovJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const pending = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM gov_event_outbox
     WHERE status = 'pending'`,
  );
  const failed = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM gov_event_outbox
     WHERE status = 'failed'`,
  );
  reportCount(ctx, "maintenance.outbox-backlog.pending", pending);
  reportCount(ctx, "maintenance.outbox-backlog.failed", failed);
};

const outboxDispatch: GovJobTaskHandler = async (ctx) => {
  const { createGovEventRuntime } = await import(
    "../events/outbox-runtime.ts"
  );
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  const runtime = createGovEventRuntime(
    await getDatabaseClient(),
  );
  const result = await runtime.relay.runOnce(50);
  reportCount(ctx, "maintenance.outbox-dispatch.processed", result.processed);
  reportCount(ctx, "maintenance.outbox-dispatch.failed", result.failed);
};

const auditLogReview: GovJobTaskHandler = async (ctx) => {
  const db = await jobDb();
  const count = await queryCount(
    db,
    `SELECT COUNT(*)::text AS count FROM gov_audit_logs
     WHERE created_at > now() - interval '7 days'`,
  );
  reportCount(ctx, "maintenance.audit-log-review.weekly", count);
};


// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const govJobHandlers: GovJobTaskHandlerMap = {
  "board-reports.stale-record-review": BoardreportsStaleRecordReview,
  "decision-rights.record-count": DecisionrightsRecordCount,
  "delegations.stale-record-review": DelegationsStaleRecordReview,
  "governance-calendar.stale-record-review": GovernancecalendarStaleRecordReview,
  "org-changes.record-count": OrgchangesRecordCount,
  "organisation-units.stale-record-review": OrganisationunitsStaleRecordReview,
  "policies.stale-record-review": PoliciesStaleRecordReview,
  "raci-assignments.record-count": RaciassignmentsRecordCount,
  "role-assignments.stale-record-review": RoleassignmentsStaleRecordReview,
  "roles.stale-record-review": RolesStaleRecordReview,
  "maintenance.outbox-backlog": outboxBacklog,
  "maintenance.outbox-dispatch": outboxDispatch,
  "maintenance.audit-log-review": auditLogReview,
};
