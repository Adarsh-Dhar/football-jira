# WorkflowTemplates workflow — change impact engine

Route base: `/workflow-templates` under `/modules/change-impact-engine`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `IMPACT_WORKFLOW_TEMPLATES_INVALID_TRANSITION`.

## Actions

- `workflow-templates.create`
- `workflow-templates.update`

## Events

`impact.workflow_templates.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
