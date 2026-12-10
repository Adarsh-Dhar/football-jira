# ProposedActions workflow — ai manager automation

Route base: `/proposed-actions` under `/modules/ai-manager-automation`.

## Lifecycle

Status values (DB CHECK constraint):

`proposed` → `approved` → `rejected`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `AUTOM_PROPOSED_ACTIONS_INVALID_TRANSITION`.

## Actions

- `proposed-actions.approve`
- `proposed-actions.create`
- `proposed-actions.reject`
- `proposed-actions.update`

## Events

`autom.proposed_actions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
