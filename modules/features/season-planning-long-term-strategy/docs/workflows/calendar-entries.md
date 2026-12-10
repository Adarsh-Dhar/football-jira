# CalendarEntries workflow — season planning long term strategy

Route base: `/calendar-entries` under `/modules/season-planning-long-term-strategy`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `confirmed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEASON_CALENDAR_ENTRIES_INVALID_TRANSITION`.

## Actions

- `calendar-entries.create`
- `calendar-entries.update`

## Events

`season.calendar_entries.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
