# Database schema — club knowledge standard operating procedures

6 domain tables, plus `sop_audit_logs` and `sop_event_outbox`.

Domain tables:

- `sop_documents`
- `sop_document_versions`
- `sop_procedures`
- `sop_checklists`
- `sop_templates`
- `sop_acknowledgements`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
