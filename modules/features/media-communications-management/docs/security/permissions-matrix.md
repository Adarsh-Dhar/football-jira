# Permissions matrix — media communications management

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `media.media-requests.read` |
| `Manage` | `media.media-requests.manage` |
| `Approve` | `media.media-requests.approve` |
| `Read` | `media.press-conferences.read` |
| `Manage` | `media.press-conferences.manage` |
| `Read` | `media.accreditations.read` |
| `Manage` | `media.accreditations.manage` |
| `Approve` | `media.accreditations.approve` |
| `Read` | `media.restricted.statements.read` |
| `Manage` | `media.restricted.statements.manage` |
| `Approve` | `media.restricted.statements.approve` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
