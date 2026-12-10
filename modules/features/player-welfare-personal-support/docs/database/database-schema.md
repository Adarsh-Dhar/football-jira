# Database schema — player welfare personal support

12 domain tables, plus `welf_audit_logs` and `welf_event_outbox`.

Domain tables:

- `welf_profiles`
- `welf_check_ins`
- `welf_support_requests`
- `welf_counselling_appointments`
- `welf_workload_concerns`
- `welf_family_support`
- `welf_relocation_assistance`
- `welf_language_support`
- `welf_financial_education`
- `welf_career_development`
- `welf_retirement_transition`
- `welf_grievances`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
