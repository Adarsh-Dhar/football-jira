# AgentCommunications workflow — player relations management

Route base: `/agent-communications` under `/modules/player-relations-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `agent-communications.create`
- `agent-communications.update`

## Events

`rel.agent_communications.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
