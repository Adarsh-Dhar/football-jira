# SurveyResponses workflow — player relations management

Route base: `/survey-responses` under `/modules/player-relations-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `survey-responses.create`
- `survey-responses.update`

## Events

`rel.survey_responses.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
