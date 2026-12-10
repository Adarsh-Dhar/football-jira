# Registrations workflow — contracts transfers registration

Route base: `/registrations` under `/modules/contracts-transfers-registration`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `submitted` → `registered` → `rejected`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CTR_REGISTRATIONS_INVALID_TRANSITION`.

## Actions

- `registrations.create`
- `registrations.submit`
- `registrations.update`

## Events

`ctr.registrations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
