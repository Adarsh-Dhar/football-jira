# Migrations — facilities infrastructure maintenance

13 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_fac_facilities`
- `002_create_fac_bookings`
- `003_create_fac_repair_requests`
- `004_create_fac_maintenance_schedules`
- `005_create_fac_inspections`
- `006_create_fac_assets`
- `007_create_fac_contractors`
- `008_create_fac_incidents`
- `009_create_fac_cleaning_schedules`
- `010_create_fac_vehicles`
- `011_create_fac_audit_logs`
- `012_create_fac_event_outbox`
- `013_extend_fac_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
