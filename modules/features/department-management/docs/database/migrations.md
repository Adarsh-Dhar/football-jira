# Migrations — department management

8 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_dept_departments`
- `002_create_dept_members`
- `003_create_dept_responsibilities`
- `004_create_dept_objectives`
- `005_create_dept_cross_department_requests`
- `006_create_dept_audit_logs`
- `007_create_dept_event_outbox`
- `008_create_dept_reference_data_and_outbox_columns`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
