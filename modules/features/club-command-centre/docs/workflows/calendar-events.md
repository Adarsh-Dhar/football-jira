# CalendarEvents workflow — club command centre

Route base: `/calendar-events` under `/modules/club-command-centre`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `cancelled` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CMD_CALENDAR_EVENTS_INVALID_TRANSITION`.

## Actions

- `calendar-events.create`
- `calendar-events.update`

## Events

`cmd.calendar_events.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
