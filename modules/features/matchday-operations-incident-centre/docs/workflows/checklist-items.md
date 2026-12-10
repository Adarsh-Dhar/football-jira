# ChecklistItems workflow — matchday operations incident centre

Route base: `/checklist-items` under `/modules/matchday-operations-incident-centre`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `done` → `blocked`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MDAY_CHECKLIST_ITEMS_INVALID_TRANSITION`.

## Actions

- `checklist-items.complete`
- `checklist-items.create`
- `checklist-items.update`

## Events

`mday.checklist_items.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
