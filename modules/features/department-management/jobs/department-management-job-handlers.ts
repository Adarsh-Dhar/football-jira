import type {
  DepartmentManagementJobTaskHandler,
  DepartmentManagementJobTaskHandlerMap,
} from "./job-task-handlers.ts";
import type { JobExecutionContext } from "./job.types.ts";
import {
  jobDb,
  queryCount,
  queryRows,
  reportCount,
  reportFindings,
} from "./job-helpers.ts";
import { createDepartmentEventRuntime } from "../events/outbox-runtime.ts";

/**
 * Department-management job handlers.
 *
 * Every registered task performs a real check against the
 * module schema. Review/monitor jobs log the records they
 * find (the notification pipeline is a separate concern);
 * the outbox-dispatch job drains dept_event_outbox through
 * the module event runtime.
 */

// ---------------------------------------------------------------------------
// departments
// ---------------------------------------------------------------------------

const hierarchyReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT d.id, d.club_id, d.name, d.code, d.parent_id,
              p.status AS parent_status
       FROM dept_departments d
       LEFT JOIN dept_departments p
         ON p.id = d.parent_id AND p.club_id = d.club_id
       WHERE d.status = 'active'
         AND d.parent_id IS NOT NULL
         AND (p.id IS NULL OR p.status <> 'active')
       ORDER BY d.club_id, d.name`,
    );
    reportFindings(ctx, "departments.hierarchy-review", rows);
  };

const headVacancyReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, club_id, name, code
       FROM dept_departments
       WHERE status = 'active' AND head_id IS NULL
       ORDER BY club_id, name`,
    );
    reportFindings(
      ctx,
      "departments.head-vacancy-review",
      rows,
    );
  };

const codeDuplicateReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT club_id, UPPER(code) AS code, COUNT(*)::int AS copies
       FROM dept_departments
       GROUP BY club_id, UPPER(code)
       HAVING COUNT(*) > 1
       ORDER BY copies DESC`,
    );
    reportFindings(
      ctx,
      "departments.code-duplicate-review",
      rows,
    );
  };

const archivedChildrenReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT d.id, d.club_id, d.name,
              COUNT(c.id)::int AS active_children
       FROM dept_departments d
       JOIN dept_departments c
         ON c.parent_id = d.id AND c.club_id = d.club_id
       WHERE d.status = 'archived' AND c.status = 'active'
       GROUP BY d.id, d.club_id, d.name
       ORDER BY active_children DESC`,
    );
    reportFindings(
      ctx,
      "departments.archived-children-review",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// members
// ---------------------------------------------------------------------------

const orphanedMembershipReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT m.id, m.club_id, m.department_id, m.person_id,
              d.status AS department_status
       FROM dept_members m
       LEFT JOIN dept_departments d
         ON d.id = m.department_id AND d.club_id = m.club_id
       WHERE m.status = 'active'
         AND (d.id IS NULL OR d.status <> 'active')
       ORDER BY m.club_id, m.created_at`,
    );
    reportFindings(
      ctx,
      "members.orphaned-membership-review",
      rows,
    );
  };

const duplicateMembershipReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT club_id, department_id, person_id,
              COUNT(*)::int AS copies
       FROM dept_members
       WHERE status = 'active'
       GROUP BY club_id, department_id, person_id
       HAVING COUNT(*) > 1
       ORDER BY copies DESC`,
    );
    reportFindings(
      ctx,
      "members.duplicate-membership-review",
      rows,
    );
  };

const missingRoleReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT id, club_id, department_id, person_id
       FROM dept_members
       WHERE status = 'active'
         AND (role_title IS NULL OR btrim(role_title) = '')
       ORDER BY club_id, created_at`,
    );
    reportFindings(ctx, "members.missing-role-review", rows);
  };

// ---------------------------------------------------------------------------
// responsibilities
// ---------------------------------------------------------------------------

const orphanedResponsibilityReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT r.id, r.club_id, r.department_id, r.title,
              d.status AS department_status
       FROM dept_responsibilities r
       LEFT JOIN dept_departments d
         ON d.id = r.department_id AND d.club_id = r.club_id
       WHERE d.id IS NULL OR d.status <> 'active'
       ORDER BY r.club_id, r.title`,
    );
    reportFindings(
      ctx,
      "responsibilities.orphaned-review",
      rows,
    );
  };

const responsibilityCoverageReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT d.id, d.club_id, d.name, d.code
       FROM dept_departments d
       WHERE d.status = 'active'
         AND NOT EXISTS (
           SELECT 1 FROM dept_responsibilities r
           WHERE r.department_id = d.id AND r.club_id = d.club_id
         )
       ORDER BY d.club_id, d.name`,
    );
    reportFindings(
      ctx,
      "responsibilities.coverage-review",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// objectives
// ---------------------------------------------------------------------------

const overdueObjectivesReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT o.id, o.club_id, o.department_id, o.title,
              o.due_on, o.status
       FROM dept_objectives o
       WHERE o.due_on IS NOT NULL
         AND o.due_on < CURRENT_DATE
         AND o.status IN ('open', 'in_progress')
       ORDER BY o.due_on`,
    );
    reportFindings(ctx, "objectives.overdue-review", rows);
  };

const dueSoonObjectivesReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT o.id, o.club_id, o.department_id, o.title,
              o.due_on, o.status
       FROM dept_objectives o
       WHERE o.due_on IS NOT NULL
         AND o.due_on BETWEEN CURRENT_DATE
             AND CURRENT_DATE + interval '7 days'
         AND o.status IN ('open', 'in_progress')
       ORDER BY o.due_on`,
    );
    reportFindings(ctx, "objectives.due-soon-review", rows);
  };

const staleObjectivesReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT o.id, o.club_id, o.department_id, o.title,
              o.due_on, o.status, o.created_at
       FROM dept_objectives o
       WHERE o.status = 'open'
         AND o.created_at < now() - interval '90 days'
       ORDER BY o.created_at`,
    );
    reportFindings(ctx, "objectives.stale-review", rows);
  };

// ---------------------------------------------------------------------------
// cross-department requests
// ---------------------------------------------------------------------------

const overdueRequestsReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT c.id, c.club_id, c.from_department_id,
              c.to_department_id, c.title, c.due_on, c.status
       FROM dept_cross_department_requests c
       WHERE c.due_on IS NOT NULL
         AND c.due_on < CURRENT_DATE
         AND c.status IN ('open', 'accepted')
       ORDER BY c.due_on`,
    );
    reportFindings(
      ctx,
      "cross-department-requests.overdue-review",
      rows,
    );
  };

const staleOpenRequestsReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT c.id, c.club_id, c.title, c.created_at
       FROM dept_cross_department_requests c
       WHERE c.status = 'open'
         AND c.created_at < now() - interval '14 days'
       ORDER BY c.created_at`,
    );
    reportFindings(
      ctx,
      "cross-department-requests.stale-open-review",
      rows,
    );
  };

const acceptedStaleRequestsReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT c.id, c.club_id, c.title, c.updated_at
       FROM dept_cross_department_requests c
       WHERE c.status = 'accepted'
         AND c.updated_at < now() - interval '30 days'
       ORDER BY c.updated_at`,
    );
    reportFindings(
      ctx,
      "cross-department-requests.accepted-stale-review",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// events
// ---------------------------------------------------------------------------

const outboxDispatch: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const runtime = createDepartmentEventRuntime(db);
    const result = await runtime.relay.runOnce(50);
    reportCount(
      ctx,
      "events.outbox-dispatch:processed",
      result.processed,
    );
    reportCount(
      ctx,
      "events.outbox-dispatch:failed",
      result.failed,
    );
    const foreign = await runtime.drainForeign();
    reportCount(
      ctx,
      "events.outbox-dispatch:foreign_processed",
      foreign.processed,
    );
    reportCount(
      ctx,
      "events.outbox-dispatch:foreign_failed",
      foreign.failed,
    );
  };

// ---------------------------------------------------------------------------
// maintenance
// ---------------------------------------------------------------------------

const auditRetentionReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const count = await queryCount(
      db,
      `SELECT COUNT(*)::text AS count FROM dept_audit_logs
       WHERE created_at < now() - interval '365 days'`,
    );
    reportCount(
      ctx,
      "maintenance.audit-retention-review",
      count,
    );
  };

const referenceDataReview: DepartmentManagementJobTaskHandler =
  async (ctx) => {
    const db = await jobDb();
    const rows = await queryRows(
      db,
      `SELECT domain, key, club_id
       FROM dept_reference_data
       WHERE active = false
       ORDER BY domain, key`,
    );
    reportFindings(
      ctx,
      "maintenance.reference-data-review",
      rows,
    );
  };

// ---------------------------------------------------------------------------
// handler map
// ---------------------------------------------------------------------------

export const departmentManagementJobHandlers: DepartmentManagementJobTaskHandlerMap =
  {
    "departments.hierarchy-review": hierarchyReview,
    "departments.head-vacancy-review": headVacancyReview,
    "departments.code-duplicate-review": codeDuplicateReview,
    "departments.archived-children-review":
      archivedChildrenReview,

    "members.orphaned-membership-review":
      orphanedMembershipReview,
    "members.duplicate-membership-review":
      duplicateMembershipReview,
    "members.missing-role-review": missingRoleReview,

    "responsibilities.orphaned-review":
      orphanedResponsibilityReview,
    "responsibilities.coverage-review":
      responsibilityCoverageReview,

    "objectives.overdue-review": overdueObjectivesReview,
    "objectives.due-soon-review": dueSoonObjectivesReview,
    "objectives.stale-review": staleObjectivesReview,

    "cross-department-requests.overdue-review":
      overdueRequestsReview,
    "cross-department-requests.stale-open-review":
      staleOpenRequestsReview,
    "cross-department-requests.accepted-stale-review":
      acceptedStaleRequestsReview,

    "events.outbox-dispatch": outboxDispatch,

    "maintenance.audit-retention-review": auditRetentionReview,
    "maintenance.reference-data-review": referenceDataReview,
  };
