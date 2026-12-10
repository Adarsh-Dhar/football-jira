# Migrations — travel logistics management

12 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_logi_trips`
- `002_create_logi_itineraries`
- `003_create_logi_bookings`
- `004_create_logi_traveller_manifest`
- `005_create_logi_transfers`
- `006_create_logi_equipment_shipments`
- `007_create_logi_travel_documents`
- `008_create_logi_disruptions`
- `009_create_logi_travel_safety_plans`
- `010_create_logi_audit_logs`
- `011_create_logi_event_outbox`
- `012_extend_logi_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
