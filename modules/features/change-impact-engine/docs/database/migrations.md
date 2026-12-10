# Migrations — change impact engine

9 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_impact_change_events`
- `002_create_impact_impact_assessments`
- `003_create_impact_affected_modules`
- `004_create_impact_action_plans`
- `005_create_impact_rules`
- `006_create_impact_workflow_templates`
- `007_create_impact_workflow_runs`
- `008_create_impact_audit_logs`
- `009_create_impact_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
