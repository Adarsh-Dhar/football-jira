# Migrations — player relations management

16 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_rel_meetings`
- `002_create_rel_feedback_sessions`
- `003_create_rel_concerns_requests`
- `004_create_rel_grievances`
- `005_create_rel_leadership_group`
- `006_create_rel_development_objectives`
- `007_create_rel_mentoring`
- `008_create_rel_agent_communications`
- `009_create_rel_contract_discussions`
- `010_create_rel_surveys`
- `011_create_rel_survey_responses`
- `012_create_rel_recognitions`
- `013_create_rel_exit_interviews`
- `014_create_rel_audit_logs`
- `015_create_rel_event_outbox`
- `016_extend_rel_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
