# GamePlans workflow — tactical strategy decision management

Route base: `/game-plans` under `/modules/tactical-strategy-decision-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved` → `archived`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `TACT_GAME_PLANS_INVALID_TRANSITION`.

## Actions

- `game-plans.approve`
- `game-plans.create`
- `game-plans.reject`
- `game-plans.update`

## Events

`tact.game_plans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
