# Migrations — medical performance coordination

13 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_medp_appointments`
- `002_create_medp_staff_rosters`
- `003_create_medp_availability_feed`
- `004_create_medp_clearance_requests`
- `005_create_medp_screening_schedules`
- `006_create_medp_matchday_cover`
- `007_create_medp_treatment_rooms`
- `008_create_medp_supplies`
- `009_create_medp_system_links`
- `010_create_medp_coordination_tasks`
- `011_create_medp_audit_logs`
- `012_create_medp_event_outbox`
- `013_extend_outbox_and_reference_data`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
