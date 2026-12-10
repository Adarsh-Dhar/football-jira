# ContentCalendar workflow — player pr personal branding reputation

Route base: `/content-calendar` under `/modules/player-pr-personal-branding-reputation`.

## Lifecycle

Status values (DB CHECK constraint):

`idea` → `drafted` → `approved` → `published`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `PPR_CONTENT_CALENDAR_INVALID_TRANSITION`.

## Actions

- `content-calendar.approve`
- `content-calendar.create`
- `content-calendar.reject`
- `content-calendar.update`

## Events

`ppr.content_calendar.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
