# ImpactAssessments workflow — change impact engine

Route base: `/impact-assessments` under `/modules/change-impact-engine`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `complete`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `IMPACT_IMPACT_ASSESSMENTS_INVALID_TRANSITION`.

## Actions

- `impact-assessments.create`
- `impact-assessments.update`

## Events

`impact.impact_assessments.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
