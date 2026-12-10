# MatchDocuments workflow — match officials competition administration

Route base: `/match-documents` under `/modules/match-officials-competition-administration`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `submitted`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMP_MATCH_DOCUMENTS_INVALID_TRANSITION`.

## Actions

- `match-documents.create`
- `match-documents.update`

## Events

`comp.match_documents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
