# Migrations — matchday operations incident centre

7 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_mday_matchday_plans`
- `002_create_mday_checklist_items`
- `003_create_mday_incidents`
- `004_create_mday_emergency_procedures`
- `005_create_mday_audit_logs`
- `006_create_mday_event_outbox`
- `007_extend_mday_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
