# Database schema — nutrition catering management

8 domain tables, plus `nutr_audit_logs` and `nutr_event_outbox`.

Domain tables:

- `nutr_menus`
- `nutr_meal_plans`
- `nutr_dietary_requirements`
- `nutr_catering_orders`
- `nutr_matchday_catering`
- `nutr_stock_items`
- `nutr_supplement_approvals`
- `nutr_feedback`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
