# Migrations — kit equipment management

11 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_kit_items`
- `002_create_kit_stock_levels`
- `003_create_kit_issues`
- `004_create_kit_matchday_kit_plans`
- `005_create_kit_readiness_checklists`
- `006_create_kit_laundry_batches`
- `007_create_kit_repairs`
- `008_create_kit_orders`
- `009_create_kit_audit_logs`
- `010_create_kit_event_outbox`
- `011_extend_kit_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
