# Permissions matrix — recruitment scouting talent identification

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `recruit.scouting-assignments.read` |
| `Manage` | `recruit.scouting-assignments.manage` |
| `Approve` | `recruit.scouting-assignments.approve` |
| `Read` | `recruit.restricted.targets.read` |
| `Manage` | `recruit.restricted.targets.manage` |
| `Read` | `recruit.restricted.scouting-reports.read` |
| `Manage` | `recruit.restricted.scouting-reports.manage` |
| `Approve` | `recruit.restricted.scouting-reports.approve` |
| `Read` | `recruit.shortlists.read` |
| `Manage` | `recruit.shortlists.manage` |
| `Read` | `recruit.meetings.read` |
| `Manage` | `recruit.meetings.manage` |
| `Read` | `recruit.restricted.approvals.read` |
| `Manage` | `recruit.restricted.approvals.manage` |
| `Approve` | `recruit.restricted.approvals.approve` |
| `Read` | `recruit.trials.read` |
| `Manage` | `recruit.trials.manage` |
| `Read` | `recruit.restricted.due-diligence.read` |
| `Manage` | `recruit.restricted.due-diligence.manage` |
| `Read` | `recruit.restricted.medical-requests.read` |
| `Manage` | `recruit.restricted.medical-requests.manage` |
| `Read` | `recruit.reports.read` |
| `Manage` | `recruit.reports.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
