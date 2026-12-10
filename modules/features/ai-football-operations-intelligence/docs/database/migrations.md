# Migrations — ai football operations intelligence

7 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_aiops_agents`
- `002_create_aiops_queries`
- `003_create_aiops_suggestions`
- `004_create_aiops_briefings`
- `005_create_aiops_audit_logs`
- `006_create_aiops_event_outbox`
- `007_extend_aiops_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
