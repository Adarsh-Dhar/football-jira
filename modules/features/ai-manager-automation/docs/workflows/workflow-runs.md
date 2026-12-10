# WorkflowRuns workflow — ai manager automation

Route base: `/workflow-runs` under `/modules/ai-manager-automation`.

## Lifecycle

Status values (DB CHECK constraint):

`queued` → `running` → `awaiting_approval` → `completed` → `failed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `AUTOM_WORKFLOW_RUNS_INVALID_TRANSITION`.

## Actions

- `workflow-runs.create`
- `workflow-runs.update`

## Events

`autom.workflow_runs.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
