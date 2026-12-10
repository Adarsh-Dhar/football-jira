# CalendarEntries workflow — media marketing club communications

Route base: `/calendar-entries` under `/modules/media-marketing-club-communications`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `done` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MKTG_CALENDAR_ENTRIES_INVALID_TRANSITION`.

## Actions

- `calendar-entries.create`
- `calendar-entries.update`

## Events

`mktg.calendar_entries.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
