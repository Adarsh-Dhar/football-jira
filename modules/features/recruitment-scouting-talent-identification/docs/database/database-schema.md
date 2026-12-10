# Database schema — recruitment scouting talent identification

10 domain tables, plus `recruit_audit_logs` and `recruit_event_outbox`.

Domain tables:

- `recruit_scouting_assignments`
- `recruit_targets`
- `recruit_scouting_reports`
- `recruit_shortlists`
- `recruit_meetings`
- `recruit_approvals`
- `recruit_trials`
- `recruit_due_diligence`
- `recruit_medical_requests`
- `recruit_reports`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
