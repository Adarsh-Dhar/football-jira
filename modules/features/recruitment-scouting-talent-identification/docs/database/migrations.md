# Migrations — recruitment scouting talent identification

13 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_recruit_scouting_assignments`
- `002_create_recruit_targets`
- `003_create_recruit_scouting_reports`
- `004_create_recruit_shortlists`
- `005_create_recruit_meetings`
- `006_create_recruit_approvals`
- `007_create_recruit_trials`
- `008_create_recruit_due_diligence`
- `009_create_recruit_medical_requests`
- `010_create_recruit_reports`
- `011_create_recruit_audit_logs`
- `012_create_recruit_event_outbox`
- `013_extend_recruit_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
