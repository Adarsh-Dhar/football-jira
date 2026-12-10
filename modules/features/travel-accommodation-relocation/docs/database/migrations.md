# Migrations — travel accommodation relocation

11 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_accom_accommodations`
- `002_create_accom_reservations`
- `003_create_accom_room_allocations`
- `004_create_accom_relocation_cases`
- `005_create_accom_relocation_tasks`
- `006_create_accom_visa_applications`
- `007_create_accom_family_travel`
- `008_create_accom_housing_support`
- `009_create_accom_audit_logs`
- `010_create_accom_event_outbox`
- `011_extend_accom_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
