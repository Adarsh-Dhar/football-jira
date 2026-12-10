# Database schema — kit equipment management

8 domain tables, plus `kit_audit_logs` and `kit_event_outbox`.

Domain tables:

- `kit_items`
- `kit_stock_levels`
- `kit_issues`
- `kit_matchday_kit_plans`
- `kit_readiness_checklists`
- `kit_laundry_batches`
- `kit_repairs`
- `kit_orders`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
