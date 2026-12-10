# Database schema — facilities infrastructure maintenance

10 domain tables, plus `fac_audit_logs` and `fac_event_outbox`.

Domain tables:

- `fac_facilities`
- `fac_bookings`
- `fac_repair_requests`
- `fac_maintenance_schedules`
- `fac_inspections`
- `fac_assets`
- `fac_contractors`
- `fac_incidents`
- `fac_cleaning_schedules`
- `fac_vehicles`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
