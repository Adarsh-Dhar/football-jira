# Event catalogue — kit equipment management

Domain events emitted by this module (37 types).

| Event key | Name |
|---|---|
| `issues.created` | `kit.issues.created` |
| `issues.updated` | `kit.issues.updated` |
| `issues.issued` | `kit.issues.issued` |
| `issues.returned` | `kit.issues.returned` |
| `issues.lost` | `kit.issues.lost` |
| `items.created` | `kit.items.created` |
| `items.updated` | `kit.items.updated` |
| `items.in_stock` | `kit.items.in_stock` |
| `items.issued` | `kit.items.issued` |
| `items.repair` | `kit.items.repair` |
| `items.retired` | `kit.items.retired` |
| `laundryBatches.created` | `kit.laundry_batches.created` |
| `laundryBatches.updated` | `kit.laundry_batches.updated` |
| `laundryBatches.received` | `kit.laundry_batches.received` |
| `laundryBatches.washing` | `kit.laundry_batches.washing` |
| `laundryBatches.ready` | `kit.laundry_batches.ready` |
| `matchdayKitPlans.created` | `kit.matchday_kit_plans.created` |
| `matchdayKitPlans.updated` | `kit.matchday_kit_plans.updated` |
| `matchdayKitPlans.draft` | `kit.matchday_kit_plans.draft` |
| `matchdayKitPlans.confirmed` | `kit.matchday_kit_plans.confirmed` |
| `matchdayKitPlans.packed` | `kit.matchday_kit_plans.packed` |
| `orders.created` | `kit.orders.created` |
| `orders.updated` | `kit.orders.updated` |
| `orders.requested` | `kit.orders.requested` |
| `orders.ordered` | `kit.orders.ordered` |
| `orders.delivered` | `kit.orders.delivered` |
| `readinessChecklists.created` | `kit.readiness_checklists.created` |
| `readinessChecklists.updated` | `kit.readiness_checklists.updated` |
| `readinessChecklists.open` | `kit.readiness_checklists.open` |
| `readinessChecklists.complete` | `kit.readiness_checklists.complete` |
| `repairs.created` | `kit.repairs.created` |
| `repairs.updated` | `kit.repairs.updated` |
| `repairs.open` | `kit.repairs.open` |
| `repairs.in_progress` | `kit.repairs.in_progress` |
| `repairs.done` | `kit.repairs.done` |
| `stockLevels.created` | `kit.stock_levels.created` |
| `stockLevels.updated` | `kit.stock_levels.updated` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
