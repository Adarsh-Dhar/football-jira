# Module overview

**change impact engine** (`change-impact-engine`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/change-impact-engine`.

## Responsibilities

- ChangeEvents domain (`change-events` routes, backed by `impact_change_events`)
- ImpactAssessments domain (`impact-assessments` routes, backed by `impact_impact_assessments`)
- AffectedModules domain (`affected-modules` routes, backed by `impact_affected_modules`)
- ActionPlans domain (`action-plans` routes, backed by `impact_action_plans`)
- Rules domain (`rules` routes, backed by `impact_rules`)
- WorkflowTemplates domain (`workflow-templates` routes, backed by `impact_workflow_templates`)
- WorkflowRuns domain (`workflow-runs` routes, backed by `impact_workflow_runs`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `change-events` | `change-events` | 4 endpoints |
| `impact-assessments` | `impact-assessments` | 4 endpoints |
| `affected-modules` | `affected-modules` | 4 endpoints |
| `action-plans` | `action-plans` | 4 endpoints |
| `rules` | `rules` | 6 endpoints |
| `workflow-templates` | `workflow-templates` | 4 endpoints |
| `workflow-runs` | `workflow-runs` | 4 endpoints |

## Data

7 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `impact_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createImpactJobSystem`.
