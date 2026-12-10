# Permissions matrix — season planning long term strategy

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `season.seasons.read` |
| `Manage` | `season.seasons.manage` |
| `Read` | `season.objectives.read` |
| `Manage` | `season.objectives.manage` |
| `Approve` | `season.objectives.approve` |
| `Read` | `season.restricted.squad-plans.read` |
| `Manage` | `season.restricted.squad-plans.manage` |
| `Approve` | `season.restricted.squad-plans.approve` |
| `Read` | `season.calendar-entries.read` |
| `Manage` | `season.calendar-entries.manage` |
| `Read` | `season.restricted.budget-plans.read` |
| `Manage` | `season.restricted.budget-plans.manage` |
| `Approve` | `season.restricted.budget-plans.approve` |
| `Read` | `season.reviews.read` |
| `Manage` | `season.reviews.manage` |
| `Approve` | `season.reviews.approve` |
| `Read` | `season.initiatives.read` |
| `Manage` | `season.initiatives.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
