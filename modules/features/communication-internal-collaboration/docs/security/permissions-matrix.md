# Permissions matrix — communication internal collaboration

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `comms.message-threads.read` |
| `Manage` | `comms.message-threads.manage` |
| `Read` | `comms.announcements.read` |
| `Manage` | `comms.announcements.manage` |
| `Approve` | `comms.announcements.approve` |
| `Read` | `comms.meetings.read` |
| `Manage` | `comms.meetings.manage` |
| `Read` | `comms.action-items.read` |
| `Manage` | `comms.action-items.manage` |
| `Approve` | `comms.action-items.approve` |
| `Read` | `comms.shared-documents.read` |
| `Manage` | `comms.shared-documents.manage` |
| `Read` | `comms.restricted.escalations.read` |
| `Manage` | `comms.restricted.escalations.manage` |
| `Approve` | `comms.restricted.escalations.approve` |
| `Read` | `comms.acknowledgements.read` |
| `Manage` | `comms.acknowledgements.manage` |
| `Approve` | `comms.acknowledgements.approve` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
