# Acknowledgements workflow — communication internal collaboration

Route base: `/acknowledgements` under `/modules/communication-internal-collaboration`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `acknowledged`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMMS_ACKNOWLEDGEMENTS_INVALID_TRANSITION`.

## Actions

- `acknowledgements.acknowledge`
- `acknowledgements.create`
- `acknowledgements.update`

## Events

`comms.acknowledgements.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
