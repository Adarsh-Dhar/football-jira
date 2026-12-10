# Agents workflow — ai football operations intelligence

Route base: `/agents` under `/modules/ai-football-operations-intelligence`.

## Lifecycle

Status values (DB CHECK constraint):

`disabled` → `enabled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `AIOPS_AGENTS_INVALID_TRANSITION`.

## Actions

- `agents.create`
- `agents.update`

## Events

`aiops.agents.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
