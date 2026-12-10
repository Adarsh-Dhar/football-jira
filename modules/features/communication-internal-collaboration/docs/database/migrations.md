# Migrations — communication internal collaboration

10 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_comms_message_threads`
- `002_create_comms_announcements`
- `003_create_comms_meetings`
- `004_create_comms_action_items`
- `005_create_comms_shared_documents`
- `006_create_comms_escalations`
- `007_create_comms_acknowledgements`
- `008_create_comms_audit_logs`
- `009_create_comms_event_outbox`
- `010_extend_comms_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
