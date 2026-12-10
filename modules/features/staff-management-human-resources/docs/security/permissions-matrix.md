# Permissions matrix — staff management human resources

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `hr.staff.read` |
| `Manage` | `hr.staff.manage` |
| `Read` | `hr.restricted.contracts.read` |
| `Manage` | `hr.restricted.contracts.manage` |
| `Read` | `hr.leave-requests.read` |
| `Manage` | `hr.leave-requests.manage` |
| `Approve` | `hr.leave-requests.approve` |
| `Read` | `hr.shifts.read` |
| `Manage` | `hr.shifts.manage` |
| `Read` | `hr.training-records.read` |
| `Manage` | `hr.training-records.manage` |
| `Read` | `hr.restricted.performance-reviews.read` |
| `Manage` | `hr.restricted.performance-reviews.manage` |
| `Read` | `hr.restricted.feedback.read` |
| `Manage` | `hr.restricted.feedback.manage` |
| `Read` | `hr.restricted.grievances.read` |
| `Manage` | `hr.restricted.grievances.manage` |
| `Read` | `hr.restricted.disciplinary-cases.read` |
| `Manage` | `hr.restricted.disciplinary-cases.manage` |
| `Read` | `hr.onboarding-tasks.read` |
| `Manage` | `hr.onboarding-tasks.manage` |
| `Read` | `hr.offboarding-tasks.read` |
| `Manage` | `hr.offboarding-tasks.manage` |
| `Read` | `hr.department-transfers.read` |
| `Manage` | `hr.department-transfers.manage` |
| `Approve` | `hr.department-transfers.approve` |
| `Read` | `hr.restricted.documents.read` |
| `Manage` | `hr.restricted.documents.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
