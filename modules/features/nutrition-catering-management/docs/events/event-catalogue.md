# Event catalogue — nutrition catering management

Domain events emitted by this module (31 types).

| Event key | Name |
|---|---|
| `cateringOrders.created` | `nutr.catering_orders.created` |
| `cateringOrders.updated` | `nutr.catering_orders.updated` |
| `cateringOrders.requested` | `nutr.catering_orders.requested` |
| `cateringOrders.confirmed` | `nutr.catering_orders.confirmed` |
| `cateringOrders.delivered` | `nutr.catering_orders.delivered` |
| `dietaryRequirements.created` | `nutr.dietary_requirements.created` |
| `dietaryRequirements.updated` | `nutr.dietary_requirements.updated` |
| `feedback.created` | `nutr.feedback.created` |
| `feedback.updated` | `nutr.feedback.updated` |
| `matchdayCatering.created` | `nutr.matchday_catering.created` |
| `matchdayCatering.updated` | `nutr.matchday_catering.updated` |
| `matchdayCatering.planned` | `nutr.matchday_catering.planned` |
| `matchdayCatering.confirmed` | `nutr.matchday_catering.confirmed` |
| `matchdayCatering.served` | `nutr.matchday_catering.served` |
| `mealPlans.created` | `nutr.meal_plans.created` |
| `mealPlans.updated` | `nutr.meal_plans.updated` |
| `mealPlans.draft` | `nutr.meal_plans.draft` |
| `mealPlans.confirmed` | `nutr.meal_plans.confirmed` |
| `mealPlans.served` | `nutr.meal_plans.served` |
| `menus.created` | `nutr.menus.created` |
| `menus.updated` | `nutr.menus.updated` |
| `menus.draft` | `nutr.menus.draft` |
| `menus.approved` | `nutr.menus.approved` |
| `menus.retired` | `nutr.menus.retired` |
| `stockItems.created` | `nutr.stock_items.created` |
| `stockItems.updated` | `nutr.stock_items.updated` |
| `supplementApprovals.created` | `nutr.supplement_approvals.created` |
| `supplementApprovals.updated` | `nutr.supplement_approvals.updated` |
| `supplementApprovals.requested` | `nutr.supplement_approvals.requested` |
| `supplementApprovals.approved` | `nutr.supplement_approvals.approved` |
| `supplementApprovals.rejected` | `nutr.supplement_approvals.rejected` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
