# DietaryRequirements workflow — nutrition catering management

Route base: `/dietary-requirements` under `/modules/nutrition-catering-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `dietary-requirements.create`
- `dietary-requirements.update`

## Events

`nutr.dietary_requirements.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
