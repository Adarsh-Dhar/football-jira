# Loans workflow — contracts transfers registration

Route base: `/loans` under `/modules/contracts-transfers-registration`.

## Lifecycle

Status values (DB CHECK constraint):

`proposed` → `active` → `ended`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CTR_LOANS_INVALID_TRANSITION`.

## Actions

- `loans.create`
- `loans.update`

## Events

`ctr.loans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
