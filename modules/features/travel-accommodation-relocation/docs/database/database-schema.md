# Database schema — travel accommodation relocation

8 domain tables, plus `accom_audit_logs` and `accom_event_outbox`.

Domain tables:

- `accom_accommodations`
- `accom_reservations`
- `accom_room_allocations`
- `accom_relocation_cases`
- `accom_relocation_tasks`
- `accom_visa_applications`
- `accom_family_travel`
- `accom_housing_support`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
