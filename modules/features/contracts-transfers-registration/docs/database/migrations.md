# Migrations — contracts transfers registration

12 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_ctr_contracts`
- `002_create_ctr_renewals`
- `003_create_ctr_loans`
- `004_create_ctr_transfers`
- `005_create_ctr_registrations`
- `006_create_ctr_transfer_windows`
- `007_create_ctr_agents`
- `008_create_ctr_obligations`
- `009_create_ctr_work_permits`
- `010_create_ctr_audit_logs`
- `011_create_ctr_event_outbox`
- `012_extend_ctr_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
