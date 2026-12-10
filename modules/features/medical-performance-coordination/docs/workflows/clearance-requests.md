# ClearanceRequests workflow — medical performance coordination

Route base: `/clearance-requests` under `/modules/medical-performance-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `scheduled` → `completed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MEDP_CLEARANCE_REQUESTS_INVALID_TRANSITION`.

## Actions

- `clearance-requests.approve`
- `clearance-requests.create`
- `clearance-requests.reject`
- `clearance-requests.update`

## Events

`medp.clearance_requests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
