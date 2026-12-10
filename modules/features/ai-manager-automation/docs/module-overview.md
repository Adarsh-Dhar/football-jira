# Module overview

**ai manager automation** (`ai-manager-automation`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/ai-manager-automation`.

## Responsibilities

- AutomationRules domain (`automation-rules` routes, backed by `autom_automation_rules`)
- WorkflowRuns domain (`workflow-runs` routes, backed by `autom_workflow_runs`)
- ProposedActions domain (`proposed-actions` routes, backed by `autom_proposed_actions`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `automation-rules` | `automation-rules` | 5 endpoints |
| `workflow-runs` | `workflow-runs` | 4 endpoints |
| `proposed-actions` | `proposed-actions` | 6 endpoints |

## Data

3 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `autom_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createAutomJobSystem`.
