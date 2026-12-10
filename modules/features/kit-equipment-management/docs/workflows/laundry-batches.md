# LaundryBatches workflow — kit equipment management

Route base: `/laundry-batches` under `/modules/kit-equipment-management`.

## Lifecycle

Status values (DB CHECK constraint):

`received` → `washing` → `ready`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `KIT_LAUNDRY_BATCHES_INVALID_TRANSITION`.

## Actions

- `laundry-batches.create`
- `laundry-batches.update`

## Events

`kit.laundry_batches.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
