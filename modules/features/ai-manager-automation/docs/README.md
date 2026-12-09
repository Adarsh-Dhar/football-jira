# ai-manager-automation

Status: scaffold (all endpoints return 501).
Guide source: Navigation and section 3 (AI Manager, Automation).

AI suggests and coordinates only. It must not impose fines, give medical clearance, make disciplinary judgments or make confidential employment decisions. Enforce this in the service layer.

| Guide item | Route | Table | Access |
|---|---|---|---|
| Automation | `/automation-rules` | `autom_automation_rules` | |
| Shared workflows (e.g. new player onboarding) | `/workflow-runs` | `autom_workflow_runs` | |
| Human approval of AI actions | `/proposed-actions` | `autom_proposed_actions` | restricted |

Not built: services, repositories, jobs, events, integrations, tests.
