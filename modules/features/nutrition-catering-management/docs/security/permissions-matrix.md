# Permissions matrix — nutrition catering management

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `nutr.menus.read` |
| `Manage` | `nutr.menus.manage` |
| `Approve` | `nutr.menus.approve` |
| `Read` | `nutr.meal-plans.read` |
| `Manage` | `nutr.meal-plans.manage` |
| `Read` | `nutr.restricted.dietary-requirements.read` |
| `Manage` | `nutr.restricted.dietary-requirements.manage` |
| `Read` | `nutr.catering-orders.read` |
| `Manage` | `nutr.catering-orders.manage` |
| `Read` | `nutr.matchday-catering.read` |
| `Manage` | `nutr.matchday-catering.manage` |
| `Read` | `nutr.stock-items.read` |
| `Manage` | `nutr.stock-items.manage` |
| `Read` | `nutr.restricted.supplement-approvals.read` |
| `Manage` | `nutr.restricted.supplement-approvals.manage` |
| `Approve` | `nutr.restricted.supplement-approvals.approve` |
| `Read` | `nutr.feedback.read` |
| `Manage` | `nutr.feedback.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
