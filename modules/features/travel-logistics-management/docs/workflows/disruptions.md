# Disruptions workflow — travel logistics management

Route base: `/disruptions` under `/modules/travel-logistics-management`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `mitigating` → `resolved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `LOGI_DISRUPTIONS_INVALID_TRANSITION`.

## Actions

- `disruptions.create`
- `disruptions.update`

## Events

`logi.disruptions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
