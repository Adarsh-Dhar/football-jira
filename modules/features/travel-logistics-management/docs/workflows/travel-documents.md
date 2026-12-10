# TravelDocuments workflow — travel logistics management

Route base: `/travel-documents` under `/modules/travel-logistics-management`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `verified` → `missing`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `LOGI_TRAVEL_DOCUMENTS_INVALID_TRANSITION`.

## Actions

- `travel-documents.create`
- `travel-documents.update`

## Events

`logi.travel_documents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
