# Permissions matrix — media marketing club communications

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `mktg.content-items.read` |
| `Manage` | `mktg.content-items.manage` |
| `Approve` | `mktg.content-items.approve` |
| `Read` | `mktg.calendar-entries.read` |
| `Manage` | `mktg.calendar-entries.manage` |
| `Read` | `mktg.campaigns.read` |
| `Manage` | `mktg.campaigns.manage` |
| `Approve` | `mktg.campaigns.approve` |
| `Read` | `mktg.interviews.read` |
| `Manage` | `mktg.interviews.manage` |
| `Read` | `mktg.production-requests.read` |
| `Manage` | `mktg.production-requests.manage` |
| `Read` | `mktg.approvals.read` |
| `Manage` | `mktg.approvals.manage` |
| `Approve` | `mktg.approvals.approve` |
| `Read` | `mktg.restricted.crisis-cases.read` |
| `Manage` | `mktg.restricted.crisis-cases.manage` |
| `Approve` | `mktg.restricted.crisis-cases.approve` |
| `Read` | `mktg.performance-reports.read` |
| `Manage` | `mktg.performance-reports.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
