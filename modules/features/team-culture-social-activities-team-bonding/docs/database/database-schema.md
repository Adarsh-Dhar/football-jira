# Database schema — team culture social activities team bonding

12 domain tables, plus `culture_audit_logs` and `culture_event_outbox`.

Domain tables:

- `culture_events`
- `culture_dinner_plans`
- `culture_rsvps`
- `culture_dietary_requirements`
- `culture_transport`
- `culture_expenses`
- `culture_birthdays`
- `culture_celebrations`
- `culture_feedback`
- `culture_traditions`
- `culture_recognitions`
- `culture_social_budgets`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
