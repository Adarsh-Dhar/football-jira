# Migrations — media communications management

7 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_media_media_requests`
- `002_create_media_press_conferences`
- `003_create_media_accreditations`
- `004_create_media_statements`
- `005_create_media_audit_logs`
- `006_create_media_event_outbox`
- `007_extend_media_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
