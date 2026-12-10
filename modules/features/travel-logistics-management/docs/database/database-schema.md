# Database schema — travel logistics management

9 domain tables, plus `logi_audit_logs` and `logi_event_outbox`.

Domain tables:

- `logi_trips`
- `logi_itineraries`
- `logi_bookings`
- `logi_traveller_manifest`
- `logi_transfers`
- `logi_equipment_shipments`
- `logi_travel_documents`
- `logi_disruptions`
- `logi_travel_safety_plans`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
