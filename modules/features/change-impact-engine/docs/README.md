# change-impact-engine

Status: scaffold (all endpoints return 501).
Guide source: Section 3 - Shared workflows; Navigation 07 - Intelligence.
Permission prefix: `impact.` (restricted resources use `impact.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Event detection (e.g. player injured, match postponed) | `/change-events` | `impact_change_events` |  |
| Change impact assessment | `/impact-assessments` | `impact_impact_assessments` |  |
| Departments and modules affected | `/affected-modules` | `impact_affected_modules` |  |
| Coordinated follow-up work | `/action-plans` | `impact_action_plans` |  |
| Event-to-impact rules | `/rules` | `impact_rules` |  + approval |
| New Player Onboarding and other shared workflows | `/workflow-templates` | `impact_workflow_templates` |  |
| Workflow execution tracking | `/workflow-runs` | `impact_workflow_runs` |  |

Also generated: `impact_audit_logs`, `impact_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
