# Migrations — ai manager automation

6 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_autom_automation_rules`
- `002_create_autom_workflow_runs`
- `003_create_autom_proposed_actions`
- `004_create_autom_audit_logs`
- `005_create_autom_event_outbox`
- `006_extend_autom_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
