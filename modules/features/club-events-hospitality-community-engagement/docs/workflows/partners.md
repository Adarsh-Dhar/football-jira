# Partners workflow — club events hospitality community engagement

Route base: `/partners` under `/modules/club-events-hospitality-community-engagement`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `inactive`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CEVENT_PARTNERS_INVALID_TRANSITION`.

## Actions

- `partners.create`
- `partners.update`

## Events

`cevent.partners.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
