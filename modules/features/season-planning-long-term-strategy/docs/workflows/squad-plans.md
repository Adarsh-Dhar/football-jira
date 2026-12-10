# SquadPlans workflow — season planning long term strategy

Route base: `/squad-plans` under `/modules/season-planning-long-term-strategy`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEASON_SQUAD_PLANS_INVALID_TRANSITION`.

## Actions

- `squad-plans.approve`
- `squad-plans.create`
- `squad-plans.update`

## Events

`season.squad_plans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
