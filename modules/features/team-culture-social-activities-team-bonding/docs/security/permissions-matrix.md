# Permissions matrix — team culture social activities team bonding

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `culture.events.read` |
| `Manage` | `culture.events.manage` |
| `Read` | `culture.dinner-plans.read` |
| `Manage` | `culture.dinner-plans.manage` |
| `Read` | `culture.rsvps.read` |
| `Manage` | `culture.rsvps.manage` |
| `Read` | `culture.restricted.dietary-requirements.read` |
| `Manage` | `culture.restricted.dietary-requirements.manage` |
| `Read` | `culture.transport.read` |
| `Manage` | `culture.transport.manage` |
| `Read` | `culture.expenses.read` |
| `Manage` | `culture.expenses.manage` |
| `Read` | `culture.birthdays.read` |
| `Manage` | `culture.birthdays.manage` |
| `Read` | `culture.celebrations.read` |
| `Manage` | `culture.celebrations.manage` |
| `Read` | `culture.feedback.read` |
| `Manage` | `culture.feedback.manage` |
| `Read` | `culture.traditions.read` |
| `Manage` | `culture.traditions.manage` |
| `Read` | `culture.recognitions.read` |
| `Manage` | `culture.recognitions.manage` |
| `Read` | `culture.social-budgets.read` |
| `Manage` | `culture.social-budgets.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
