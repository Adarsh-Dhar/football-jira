# Briefings workflow — club command centre

Route base: `/briefings` under `/modules/club-command-centre`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `published` → `archived`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CMD_BRIEFINGS_INVALID_TRANSITION`.

## Actions

- `briefings.create`
- `briefings.update`

## Events

`cmd.briefings.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
