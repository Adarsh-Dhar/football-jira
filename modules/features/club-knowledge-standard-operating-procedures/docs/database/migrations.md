# Migrations — club knowledge standard operating procedures

9 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_sop_documents`
- `002_create_sop_document_versions`
- `003_create_sop_procedures`
- `004_create_sop_checklists`
- `005_create_sop_templates`
- `006_create_sop_acknowledgements`
- `007_create_sop_audit_logs`
- `008_create_sop_event_outbox`
- `009_extend_sop_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
