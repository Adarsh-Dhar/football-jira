# EventReports workflow — club events hospitality community engagement

Route base: `/event-reports` under `/modules/club-events-hospitality-community-engagement`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `final`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CEVENT_EVENT_REPORTS_INVALID_TRANSITION`.

## Actions

- `event-reports.create`
- `event-reports.update`

## Events

`cevent.event_reports.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
