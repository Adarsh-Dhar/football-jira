# RepairRequests workflow — facilities infrastructure maintenance

Route base: `/repair-requests` under `/modules/facilities-infrastructure-maintenance`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `assigned` → `in_progress` → `resolved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FAC_REPAIR_REQUESTS_INVALID_TRANSITION`.

## Actions

- `repair-requests.create`
- `repair-requests.update`

## Events

`fac.repair_requests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
