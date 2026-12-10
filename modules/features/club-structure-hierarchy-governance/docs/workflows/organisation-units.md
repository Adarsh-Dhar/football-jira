# OrganisationUnits workflow — club structure hierarchy governance

Route base: `/organisation-units` under `/modules/club-structure-hierarchy-governance`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `archived`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `GOV_ORGANISATION_UNITS_INVALID_TRANSITION`.

## Actions

- `organisation-units.create`
- `organisation-units.update`

## Events

`gov.organisation_units.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
