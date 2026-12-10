# Migrations — nutrition catering management

11 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_nutr_menus`
- `002_create_nutr_meal_plans`
- `003_create_nutr_dietary_requirements`
- `004_create_nutr_catering_orders`
- `005_create_nutr_matchday_catering`
- `006_create_nutr_stock_items`
- `007_create_nutr_supplement_approvals`
- `008_create_nutr_feedback`
- `009_create_nutr_audit_logs`
- `010_create_nutr_event_outbox`
- `011_extend_nutr_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
