# Database schema — injury management rehabilitation

13 domain tables, plus `injury_audit_logs` and `injury_event_outbox`.

Domain tables:

- `injury_injuries`
- `injury_assessments`
- `injury_treatment_plans`
- `injury_rehab_plans`
- `injury_rehab_sessions`
- `injury_milestones`
- `injury_training_restrictions`
- `injury_availability`
- `injury_return_to_training`
- `injury_clearances`
- `injury_staff_assignments`
- `injury_reports`
- `injury_reference_data`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
