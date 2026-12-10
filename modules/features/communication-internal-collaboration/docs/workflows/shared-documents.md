# SharedDocuments workflow — communication internal collaboration

Route base: `/shared-documents` under `/modules/communication-internal-collaboration`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `archived`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMMS_SHARED_DOCUMENTS_INVALID_TRANSITION`.

## Actions

- `shared-documents.create`
- `shared-documents.update`

## Events

`comms.shared_documents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
