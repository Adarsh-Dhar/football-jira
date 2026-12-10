# Database schema — player discipline fines behaviour management

9 domain tables, plus `disc_audit_logs` and `disc_event_outbox`.

Domain tables:

- `disc_policies`
- `disc_categories`
- `disc_incidents`
- `disc_sanctions`
- `disc_sanction_notifications`
- `disc_appeals`
- `disc_exemptions`
- `disc_fine_fund_entries`
- `disc_reports`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
