# Event catalogue — change impact engine

Domain events emitted by this module (33 types).

| Event key | Name |
|---|---|
| `changeEvents.detected` | `impact.change_event.detected` |
| `changeEvents.analysed` | `impact.change_event.analysed` |
| `changeEvents.actioned` | `impact.change_event.actioned` |
| `changeEvents.closed` | `impact.change_event.closed` |
| `changeEvents.ingested` | `impact.change_event.ingested` |
| `assessments.created` | `impact.assessment.created` |
| `assessments.updated` | `impact.assessment.updated` |
| `assessments.completed` | `impact.assessment.completed` |
| `affectedModules.created` | `impact.affected_module.created` |
| `affectedModules.acknowledged` | `impact.affected_module.acknowledged` |
| `affectedModules.resolved` | `impact.affected_module.resolved` |
| `affectedModules.updated` | `impact.affected_module.updated` |
| `actionPlans.created` | `impact.action_plan.created` |
| `actionPlans.updated` | `impact.action_plan.updated` |
| `actionPlans.statusChanged` | `impact.action_plan.status_changed` |
| `actionPlans.completed` | `impact.action_plan.completed` |
| `actionPlans.cancelled` | `impact.action_plan.cancelled` |
| `rules.created` | `impact.rule.created` |
| `rules.updated` | `impact.rule.updated` |
| `rules.activated` | `impact.rule.activated` |
| `rules.disabled` | `impact.rule.disabled` |
| `rules.approved` | `impact.rule.approved` |
| `rules.rejected` | `impact.rule.rejected` |
| `rules.matched` | `impact.rule.matched` |
| `workflowTemplates.created` | `impact.workflow_template.created` |
| `workflowTemplates.updated` | `impact.workflow_template.updated` |
| `workflowTemplates.activated` | `impact.workflow_template.activated` |
| `workflowTemplates.retired` | `impact.workflow_template.retired` |
| `workflowRuns.started` | `impact.workflow_run.started` |
| `workflowRuns.updated` | `impact.workflow_run.updated` |
| `workflowRuns.completed` | `impact.workflow_run.completed` |
| `workflowRuns.failed` | `impact.workflow_run.failed` |
| `workflowRuns.cancelled` | `impact.workflow_run.cancelled` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
