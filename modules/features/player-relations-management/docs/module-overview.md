# Module overview

**player relations management** (`player-relations-management`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/player-relations-management`.

## Responsibilities

- Meetings domain (`meetings` routes, backed by `rel_meetings`)
- FeedbackSessions domain (`feedback-sessions` routes, backed by `rel_feedback_sessions`)
- ConcernsRequests domain (`concerns-requests` routes, backed by `rel_concerns_requests`)
- Grievances domain (`grievances` routes, backed by `rel_grievances`)
- LeadershipGroup domain (`leadership-group` routes, backed by `rel_leadership_group`)
- DevelopmentObjectives domain (`development-objectives` routes, backed by `rel_development_objectives`)
- Mentoring domain (`mentoring` routes, backed by `rel_mentoring`)
- AgentCommunications domain (`agent-communications` routes, backed by `rel_agent_communications`)
- ContractDiscussions domain (`contract-discussions` routes, backed by `rel_contract_discussions`)
- Surveys domain (`surveys` routes, backed by `rel_surveys`)
- SurveyResponses domain (`survey-responses` routes, backed by `rel_survey_responses`)
- Recognitions domain (`recognitions` routes, backed by `rel_recognitions`)
- ExitInterviews domain (`exit-interviews` routes, backed by `rel_exit_interviews`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `meetings` | `meetings` | 4 endpoints |
| `feedback-sessions` | `feedback-sessions` | 4 endpoints |
| `concerns-requests` | `concerns-requests` | 4 endpoints |
| `grievances` | `grievances` | 4 endpoints |
| `leadership-group` | `leadership-group` | 4 endpoints |
| `development-objectives` | `development-objectives` | 4 endpoints |
| `mentoring` | `mentoring` | 4 endpoints |
| `agent-communications` | `agent-communications` | 4 endpoints |
| `contract-discussions` | `contract-discussions` | 4 endpoints |
| `surveys` | `surveys` | 4 endpoints |
| `survey-responses` | `survey-responses` | 4 endpoints |
| `recognitions` | `recognitions` | 4 endpoints |
| `exit-interviews` | `exit-interviews` | 4 endpoints |

## Data

13 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `rel_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createRelJobSystem`.
