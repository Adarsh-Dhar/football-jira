# Agents workflow — contracts transfers registration

Route base: `/agents` under `/modules/contracts-transfers-registration`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `inactive`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CTR_AGENTS_INVALID_TRANSITION`.

## Actions

- `agents.create`
- `agents.update`

## Events

`ctr.agents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
