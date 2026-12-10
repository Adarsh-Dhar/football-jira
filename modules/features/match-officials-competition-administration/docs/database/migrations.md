# Migrations — match officials competition administration

13 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_comp_competition_registrations`
- `002_create_comp_match_officials`
- `003_create_comp_correspondence`
- `004_create_comp_match_documents`
- `005_create_comp_competition_rules`
- `006_create_comp_disciplinary_notices`
- `007_create_comp_appeal_deadlines`
- `008_create_comp_eligibility_checks`
- `009_create_comp_deadlines`
- `010_create_comp_admin_reports`
- `011_create_comp_audit_logs`
- `012_create_comp_event_outbox`
- `013_extend_comp_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
