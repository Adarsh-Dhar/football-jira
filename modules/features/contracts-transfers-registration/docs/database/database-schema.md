# Database schema — contracts transfers registration

9 domain tables, plus `ctr_audit_logs` and `ctr_event_outbox`.

Domain tables:

- `ctr_contracts`
- `ctr_renewals`
- `ctr_loans`
- `ctr_transfers`
- `ctr_registrations`
- `ctr_transfer_windows`
- `ctr_agents`
- `ctr_obligations`
- `ctr_work_permits`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
