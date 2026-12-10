# Database schema — staff management human resources

13 domain tables, plus `hr_audit_logs` and `hr_event_outbox`.

Domain tables:

- `hr_staff`
- `hr_contracts`
- `hr_leave_requests`
- `hr_shifts`
- `hr_training_records`
- `hr_performance_reviews`
- `hr_feedback`
- `hr_grievances`
- `hr_disciplinary_cases`
- `hr_onboarding_tasks`
- `hr_offboarding_tasks`
- `hr_department_transfers`
- `hr_documents`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
