# Menus workflow — nutrition catering management

Route base: `/menus` under `/modules/nutrition-catering-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `NUTR_MENUS_INVALID_TRANSITION`.

## Actions

- `menus.approve`
- `menus.create`
- `menus.reject`
- `menus.update`

## Events

`nutr.menus.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
