# Module overview

**nutrition catering management** (`nutrition-catering-management`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/nutrition-catering-management`.

## Responsibilities

- Menus domain (`menus` routes, backed by `nutr_menus`)
- MealPlans domain (`meal-plans` routes, backed by `nutr_meal_plans`)
- DietaryRequirements domain (`dietary-requirements` routes, backed by `nutr_dietary_requirements`)
- CateringOrders domain (`catering-orders` routes, backed by `nutr_catering_orders`)
- MatchdayCatering domain (`matchday-catering` routes, backed by `nutr_matchday_catering`)
- StockItems domain (`stock-items` routes, backed by `nutr_stock_items`)
- SupplementApprovals domain (`supplement-approvals` routes, backed by `nutr_supplement_approvals`)
- Feedback domain (`feedback` routes, backed by `nutr_feedback`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `menus` | `menus` | 6 endpoints |
| `meal-plans` | `meal-plans` | 4 endpoints |
| `dietary-requirements` | `dietary-requirements` | 4 endpoints |
| `catering-orders` | `catering-orders` | 4 endpoints |
| `matchday-catering` | `matchday-catering` | 4 endpoints |
| `stock-items` | `stock-items` | 4 endpoints |
| `supplement-approvals` | `supplement-approvals` | 6 endpoints |
| `feedback` | `feedback` | 4 endpoints |

## Data

8 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `nutr_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createNutrJobSystem`.
