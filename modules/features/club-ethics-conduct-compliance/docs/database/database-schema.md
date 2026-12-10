# Database schema — club ethics conduct compliance

12 domain tables, plus `ethics_audit_logs` and `ethics_event_outbox`.

Domain tables:

- `ethics_policies`
- `ethics_acknowledgements`
- `ethics_declarations`
- `ethics_gifts_hospitality`
- `ethics_whistleblowing_reports`
- `ethics_investigations`
- `ethics_safeguarding_cases`
- `ethics_integrity_reports`
- `ethics_training_courses`
- `ethics_training_completions`
- `ethics_audits`
- `ethics_audit_actions`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
