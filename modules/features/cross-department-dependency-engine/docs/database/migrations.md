# Migrations — cross department dependency engine

7 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_dep_event_types`
- `002_create_dep_dependency_rules`
- `003_create_dep_dependencies`
- `004_create_dep_occurrences`
- `005_create_dep_audit_logs`
- `006_create_dep_event_outbox`
- `007_align_dep_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
