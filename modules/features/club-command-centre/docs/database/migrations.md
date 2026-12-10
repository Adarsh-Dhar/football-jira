# Migrations — club command centre

9 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_cmd_briefings`
- `002_create_cmd_calendar_events`
- `003_create_cmd_notifications`
- `004_create_cmd_kpis`
- `005_create_cmd_widgets`
- `006_create_cmd_reports`
- `007_create_cmd_audit_logs`
- `008_create_cmd_event_outbox`
- `009_extend_cmd_outbox_audit_reports_reference`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
