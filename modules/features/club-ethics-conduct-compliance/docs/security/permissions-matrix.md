# Permissions matrix — club ethics conduct compliance

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `ethics.policies.read` |
| `Manage` | `ethics.policies.manage` |
| `Approve` | `ethics.policies.approve` |
| `Read` | `ethics.acknowledgements.read` |
| `Manage` | `ethics.acknowledgements.manage` |
| `Read` | `ethics.restricted.declarations.read` |
| `Manage` | `ethics.restricted.declarations.manage` |
| `Read` | `ethics.gifts-hospitality.read` |
| `Manage` | `ethics.gifts-hospitality.manage` |
| `Approve` | `ethics.gifts-hospitality.approve` |
| `Read` | `ethics.restricted.whistleblowing-reports.read` |
| `Manage` | `ethics.restricted.whistleblowing-reports.manage` |
| `Read` | `ethics.restricted.investigations.read` |
| `Manage` | `ethics.restricted.investigations.manage` |
| `Read` | `ethics.restricted.safeguarding-cases.read` |
| `Manage` | `ethics.restricted.safeguarding-cases.manage` |
| `Read` | `ethics.restricted.integrity-reports.read` |
| `Manage` | `ethics.restricted.integrity-reports.manage` |
| `Read` | `ethics.training-courses.read` |
| `Manage` | `ethics.training-courses.manage` |
| `Read` | `ethics.training-completions.read` |
| `Manage` | `ethics.training-completions.manage` |
| `Read` | `ethics.audits.read` |
| `Manage` | `ethics.audits.manage` |
| `Read` | `ethics.audit-actions.read` |
| `Manage` | `ethics.audit-actions.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
