# Database schema — communication internal collaboration

7 domain tables, plus `comms_audit_logs` and `comms_event_outbox`.

Domain tables:

- `comms_message_threads`
- `comms_announcements`
- `comms_meetings`
- `comms_action_items`
- `comms_shared_documents`
- `comms_escalations`
- `comms_acknowledgements`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
