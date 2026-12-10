# Permissions matrix — match officials competition administration

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `comp.competition-registrations.read` |
| `Manage` | `comp.competition-registrations.manage` |
| `Read` | `comp.match-officials.read` |
| `Manage` | `comp.match-officials.manage` |
| `Read` | `comp.correspondence.read` |
| `Manage` | `comp.correspondence.manage` |
| `Read` | `comp.match-documents.read` |
| `Manage` | `comp.match-documents.manage` |
| `Read` | `comp.competition-rules.read` |
| `Manage` | `comp.competition-rules.manage` |
| `Approve` | `comp.competition-rules.approve` |
| `Read` | `comp.restricted.disciplinary-notices.read` |
| `Manage` | `comp.restricted.disciplinary-notices.manage` |
| `Read` | `comp.restricted.appeal-deadlines.read` |
| `Manage` | `comp.restricted.appeal-deadlines.manage` |
| `Read` | `comp.eligibility-checks.read` |
| `Manage` | `comp.eligibility-checks.manage` |
| `Read` | `comp.deadlines.read` |
| `Manage` | `comp.deadlines.manage` |
| `Read` | `comp.admin-reports.read` |
| `Manage` | `comp.admin-reports.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
