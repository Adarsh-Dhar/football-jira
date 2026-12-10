# Job catalogue — department management

18 scheduled jobs registered in `jobs/job-registry.ts`.

| Job id | Task | Interval | Description |
|---|---|---|---|
| `responsibilities.orphaned-review` | `responsibilities.orphaned-review` | DAY | Find responsibilities whose department is missing or archived. |
| `responsibilities.coverage-review` | `responsibilities.coverage-review` | DAY | Identify active departments with no recorded responsibilities. |
| `cross-department-requests.overdue-review` | `cross-department-requests.overdue-review` | DAY | List open or accepted requests past their due date. |
| `cross-department-requests.stale-open-review` | `cross-department-requests.stale-open-review` | DAY | Identify requests still open after 14 days. |
| `cross-department-requests.accepted-stale-review` | `cross-department-requests.accepted-stale-review` | DAY | Identify accepted requests not completed after 30 days. |
| `objectives.overdue-review` | `objectives.overdue-review` | DAY | List open or in-progress objectives past their due date. |
| `objectives.due-soon-review` | `objectives.due-soon-review` | DAY | List unfinished objectives due within the next 7 days. |
| `objectives.stale-review` | `objectives.stale-review` | DAY | Identify objectives still open after 90 days. |
| `departments.hierarchy-review` | `departments.hierarchy-review` | DAY | Find active departments whose parent is missing or archived. |
| `departments.head-vacancy-review` | `departments.head-vacancy-review` | DAY | Identify active departments without an assigned head. |
| `departments.code-duplicate-review` | `departments.code-duplicate-review` | 6 * HOUR | Detect duplicate department codes within a club. |
| `departments.archived-children-review` | `departments.archived-children-review` | DAY | Find archived departments that still have active children. |
| `maintenance.audit-retention-review` | `maintenance.audit-retention-review` | DAY | Count audit records older than the 365-day retention window. |
| `maintenance.reference-data-review` | `maintenance.reference-data-review` | DAY | Review inactive or orphaned department reference data rows. |
| `members.orphaned-membership-review` | `members.orphaned-membership-review` | DAY | Find active memberships pointing at missing or archived departments. |
| `members.duplicate-membership-review` | `members.duplicate-membership-review` | 6 * HOUR | Detect duplicate active memberships for the same person and department. |
| `members.missing-role-review` | `members.missing-role-review` | WEEK | Identify active members without a role title. |
| `events.outbox-dispatch` | `events.outbox-dispatch` | MINUTE | Drain the department event outbox and dispatch pending domain events. |

Jobs are defined with `defineDeptJob`
in per-domain `jobs/<domain>/index.ts` files and executed by the
module's `JobRunner`/`JobScheduler`.
