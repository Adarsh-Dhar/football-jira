# Event catalogue — ai manager automation

Domain events emitted by this module (18 types).

| Event key | Name |
|---|---|
| `automationRules.created` | `autom.automation_rules.created` |
| `automationRules.updated` | `autom.automation_rules.updated` |
| `automationRules.draft` | `autom.automation_rules.draft` |
| `automationRules.approved` | `autom.automation_rules.approved` |
| `automationRules.enabled` | `autom.automation_rules.enabled` |
| `automationRules.disabled` | `autom.automation_rules.disabled` |
| `proposedActions.created` | `autom.proposed_actions.created` |
| `proposedActions.updated` | `autom.proposed_actions.updated` |
| `proposedActions.proposed` | `autom.proposed_actions.proposed` |
| `proposedActions.approved` | `autom.proposed_actions.approved` |
| `proposedActions.rejected` | `autom.proposed_actions.rejected` |
| `workflowRuns.created` | `autom.workflow_runs.created` |
| `workflowRuns.updated` | `autom.workflow_runs.updated` |
| `workflowRuns.queued` | `autom.workflow_runs.queued` |
| `workflowRuns.running` | `autom.workflow_runs.running` |
| `workflowRuns.awaiting_approval` | `autom.workflow_runs.awaiting_approval` |
| `workflowRuns.completed` | `autom.workflow_runs.completed` |
| `workflowRuns.failed` | `autom.workflow_runs.failed` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
