# Database schema — medical performance coordination

11 domain tables, plus `medp_audit_logs` and `medp_event_outbox`.

Domain tables:

- `medp_appointments`
- `medp_staff_rosters`
- `medp_availability_feed`
- `medp_clearance_requests`
- `medp_screening_schedules`
- `medp_matchday_cover`
- `medp_treatment_rooms`
- `medp_supplies`
- `medp_system_links`
- `medp_coordination_tasks`
- `medp_reference_data`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
