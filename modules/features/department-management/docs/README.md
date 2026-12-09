# department-management

Status: scaffold (all endpoints return 501).
Guide source: Navigation 05 - People & Culture (Departments & Staff).
Permission prefix: `dept.` (restricted resources use `dept.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Departments | `/departments` | `dept_departments` |  |
| Department membership | `/members` | `dept_members` |  |
| Department responsibilities | `/responsibilities` | `dept_responsibilities` |  |
| Department objectives | `/objectives` | `dept_objectives` |  |
| Cross-department handovers | `/cross-department-requests` | `dept_cross_department_requests` |  |

Also generated: `dept_audit_logs`, `dept_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
