# Database schema — player relations management

13 domain tables, plus `rel_audit_logs` and `rel_event_outbox`.

Domain tables:

- `rel_meetings`
- `rel_feedback_sessions`
- `rel_concerns_requests`
- `rel_grievances`
- `rel_leadership_group`
- `rel_development_objectives`
- `rel_mentoring`
- `rel_agent_communications`
- `rel_contract_discussions`
- `rel_surveys`
- `rel_survey_responses`
- `rel_recognitions`
- `rel_exit_interviews`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
