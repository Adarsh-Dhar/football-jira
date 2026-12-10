# Permissions matrix — club knowledge standard operating procedures

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `sop.documents.read` |
| `Manage` | `sop.documents.manage` |
| `Approve` | `sop.documents.approve` |
| `Read` | `sop.document-versions.read` |
| `Manage` | `sop.document-versions.manage` |
| `Read` | `sop.procedures.read` |
| `Manage` | `sop.procedures.manage` |
| `Approve` | `sop.procedures.approve` |
| `Read` | `sop.checklists.read` |
| `Manage` | `sop.checklists.manage` |
| `Read` | `sop.templates.read` |
| `Manage` | `sop.templates.manage` |
| `Read` | `sop.acknowledgements.read` |
| `Manage` | `sop.acknowledgements.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
