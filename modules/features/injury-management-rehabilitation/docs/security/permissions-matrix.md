# Permissions matrix — injury management rehabilitation

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `injury.restricted.injuries.read` |
| `Manage` | `injury.restricted.injuries.manage` |
| `Read` | `injury.restricted.assessments.read` |
| `Manage` | `injury.restricted.assessments.manage` |
| `Read` | `injury.restricted.treatment-plans.read` |
| `Manage` | `injury.restricted.treatment-plans.manage` |
| `Read` | `injury.restricted.rehab-plans.read` |
| `Manage` | `injury.restricted.rehab-plans.manage` |
| `Read` | `injury.restricted.rehab-sessions.read` |
| `Manage` | `injury.restricted.rehab-sessions.manage` |
| `Read` | `injury.restricted.milestones.read` |
| `Manage` | `injury.restricted.milestones.manage` |
| `Read` | `injury.training-restrictions.read` |
| `Manage` | `injury.training-restrictions.manage` |
| `Read` | `injury.availability.read` |
| `Manage` | `injury.availability.manage` |
| `Read` | `injury.return-to-training.read` |
| `Manage` | `injury.return-to-training.manage` |
| `Read` | `injury.restricted.clearances.read` |
| `Manage` | `injury.restricted.clearances.manage` |
| `Approve` | `injury.restricted.clearances.approve` |
| `Read` | `injury.restricted.staff-assignments.read` |
| `Manage` | `injury.restricted.staff-assignments.manage` |
| `Read` | `injury.reports.read` |
| `Manage` | `injury.reports.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
