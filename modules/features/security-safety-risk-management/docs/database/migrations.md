# Migrations — security safety risk management

10 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_sec_access_passes`
- `002_create_sec_visitors`
- `003_create_sec_security_plans`
- `004_create_sec_incidents`
- `005_create_sec_inspections`
- `006_create_sec_procedures`
- `007_create_sec_risks`
- `008_create_sec_audit_logs`
- `009_create_sec_event_outbox`
- `010_extend_sec_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
