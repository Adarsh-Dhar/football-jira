# Database schema — club events hospitality community engagement

8 domain tables, plus `cevent_audit_logs` and `cevent_event_outbox`.

Domain tables:

- `cevent_events`
- `cevent_registrations`
- `cevent_guests`
- `cevent_appearances`
- `cevent_hospitality_packages`
- `cevent_partners`
- `cevent_expenditure`
- `cevent_event_reports`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
