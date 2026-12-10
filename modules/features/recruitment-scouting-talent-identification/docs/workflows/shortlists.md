# Shortlists workflow — recruitment scouting talent identification

Route base: `/shortlists` under `/modules/recruitment-scouting-talent-identification`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `RECRUIT_SHORTLISTS_INVALID_TRANSITION`.

## Actions

- `shortlists.create`
- `shortlists.update`

## Events

`recruit.shortlists.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
