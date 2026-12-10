# Documents workflow — club knowledge standard operating procedures

Route base: `/documents` under `/modules/club-knowledge-standard-operating-procedures`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `in_review` → `published` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SOP_DOCUMENTS_INVALID_TRANSITION`.

## Actions

- `documents.approve`
- `documents.create`
- `documents.reject`
- `documents.update`

## Events

`sop.documents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
