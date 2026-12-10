# WorkflowRuns workflow — change impact engine

Route base: `/workflow-runs` under `/modules/change-impact-engine`.

## Lifecycle

Status values (DB CHECK constraint):

`running` → `completed` → `failed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `IMPACT_WORKFLOW_RUNS_INVALID_TRANSITION`.

## Actions

- `workflow-runs.create`
- `workflow-runs.update`

## Events

`impact.workflow_runs.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
