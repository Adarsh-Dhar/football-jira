# Permissions matrix — suspension player eligibility management

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `elig.card-events.read` |
| `Manage` | `elig.card-events.manage` |
| `Read` | `elig.threshold-rules.read` |
| `Manage` | `elig.threshold-rules.manage` |
| `Approve` | `elig.threshold-rules.approve` |
| `Read` | `elig.suspensions.read` |
| `Manage` | `elig.suspensions.manage` |
| `Read` | `elig.suspension-matches.read` |
| `Manage` | `elig.suspension-matches.manage` |
| `Read` | `elig.appeals.read` |
| `Manage` | `elig.appeals.manage` |
| `Read` | `elig.eligibility-checks.read` |
| `Manage` | `elig.eligibility-checks.manage` |
| `Read` | `elig.restricted.internal-restrictions.read` |
| `Manage` | `elig.restricted.internal-restrictions.manage` |
| `Approve` | `elig.restricted.internal-restrictions.approve` |
| `Read` | `elig.squad-alerts.read` |
| `Manage` | `elig.squad-alerts.manage` |
| `Read` | `elig.reports.read` |
| `Manage` | `elig.reports.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
