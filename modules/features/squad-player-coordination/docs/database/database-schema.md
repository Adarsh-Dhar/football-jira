# Database schema — squad player coordination

9 domain tables, plus `squad_audit_logs` and `squad_event_outbox`.

Domain tables:

- `squad_players`
- `squad_squads`
- `squad_memberships`
- `squad_availability`
- `squad_selections`
- `squad_onboarding_tasks`
- `squad_calendars`
- `squad_emergency_contacts`
- `squad_reference_data`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
