# Database schema — match officials competition administration

10 domain tables, plus `comp_audit_logs` and `comp_event_outbox`.

Domain tables:

- `comp_competition_registrations`
- `comp_match_officials`
- `comp_correspondence`
- `comp_match_documents`
- `comp_competition_rules`
- `comp_disciplinary_notices`
- `comp_appeal_deadlines`
- `comp_eligibility_checks`
- `comp_deadlines`
- `comp_admin_reports`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
