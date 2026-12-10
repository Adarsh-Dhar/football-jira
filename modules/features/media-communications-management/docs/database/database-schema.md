# Database schema — media communications management

4 domain tables, plus `media_audit_logs` and `media_event_outbox`.

Domain tables:

- `media_media_requests`
- `media_press_conferences`
- `media_accreditations`
- `media_statements`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
