# kit-equipment-management

Status: scaffold (all endpoints return 501).
Guide source: Navigation 04 - Club Operations (Kit & Equipment).
Permission prefix: `kit.` (restricted resources use `kit.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Kit and equipment catalogue | `/items` | `kit_items` |  |
| Equipment storage; Inventory | `/stock-levels` | `kit_stock_levels` |  |
| Kit issue and return | `/issues` | `kit_issues` |  |
| Matchday kit; Kickoff changes | `/matchday-kit-plans` | `kit_matchday_kit_plans` |  |
| Equipment readiness | `/readiness-checklists` | `kit_readiness_checklists` |  |
| Laundry | `/laundry-batches` | `kit_laundry_batches` |  |
| Equipment repairs | `/repairs` | `kit_repairs` |  |
| Kit orders and procurement | `/orders` | `kit_orders` |  + approval |

Also generated: `kit_audit_logs`, `kit_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
