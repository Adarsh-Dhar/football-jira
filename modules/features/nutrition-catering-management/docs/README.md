# nutrition-catering-management

Status: scaffold (all endpoints return 501).
Guide source: Navigation 04 - Club Operations (Nutrition & Catering).
Permission prefix: `nutr.` (restricted resources use `nutr.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Menus | `/menus` | `nutr_menus` |  + approval |
| Meal plans | `/meal-plans` | `nutr_meal_plans` |  |
| Dietary and allergy requirements (restricted) | `/dietary-requirements` | `nutr_dietary_requirements` | restricted |
| Catering orders | `/catering-orders` | `nutr_catering_orders` |  |
| Matchday and travel catering | `/matchday-catering` | `nutr_matchday_catering` |  |
| Catering stock | `/stock-items` | `nutr_stock_items` |  |
| Approved supplement workflow (anti-doping aware) | `/supplement-approvals` | `nutr_supplement_approvals` | restricted + approval |
| Meal feedback | `/feedback` | `nutr_feedback` |  |

Also generated: `nutr_audit_logs`, `nutr_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
