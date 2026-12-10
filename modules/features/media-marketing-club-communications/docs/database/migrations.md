# Migrations — media marketing club communications

11 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_mktg_content_items`
- `002_create_mktg_calendar_entries`
- `003_create_mktg_campaigns`
- `004_create_mktg_interviews`
- `005_create_mktg_production_requests`
- `006_create_mktg_approvals`
- `007_create_mktg_crisis_cases`
- `008_create_mktg_performance_reports`
- `009_create_mktg_audit_logs`
- `010_create_mktg_event_outbox`
- `011_extend_mktg_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
