# CompetitionRegistrations workflow — match officials competition administration

Route base: `/competition-registrations` under `/modules/match-officials-competition-administration`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `submitted` → `accepted` → `rejected`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMP_COMPETITION_REGISTRATIONS_INVALID_TRANSITION`.

## Actions

- `competition-registrations.create`
- `competition-registrations.update`

## Events

`comp.competition_registrations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
