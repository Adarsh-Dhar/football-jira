# WorkPermits workflow — contracts transfers registration

Route base: `/work-permits` under `/modules/contracts-transfers-registration`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `granted` → `refused` → `expired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CTR_WORK_PERMITS_INVALID_TRANSITION`.

## Actions

- `work-permits.create`
- `work-permits.update`

## Events

`ctr.work_permits.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
