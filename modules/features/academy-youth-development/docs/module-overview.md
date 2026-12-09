# Module Overview

`academy-youth-development` is the backend for a football club's
youth academy: players, guardians, teams, coaches, training,
attendance, development, assessments, trials, registration,
contracts, pathways, safeguarding, documents, events, reports,
education commitments, scholarships, placements and fixtures.

## Route groups (21)

| Prefix | Controller | Domain |
| ------ | ---------- | ------ |
| `/players` | `playersController` | Player lifecycle, status, history |
| `/guardians` | `guardiansController` | Guardian profiles, relationships, device registration (`POST /:guardianId/devices`) |
| `/guardian-consents` | `guardianConsentsController` | Consent requests, grants, withdrawals |
| `/teams` | `teamsController` | Teams, rosters, assignments |
| `/coaches` | `coachesController` | Coach profiles, qualifications |
| `/training-sessions` | `trainingSessionsController` | Scheduling, plans, cancellation |
| `/attendance` | `attendanceController` | Registers, corrections, summaries |
| `/development-plans` | `developmentPlansController` | Plans, goals, reviews |
| `/assessments` | `assessmentsController` | Assessments and templates |
| `/trials` | `trialsController` | Trial applications and outcomes |
| `/registrations` | `registrationsController` | Season registration workflow |
| `/contracts` | `contractsController` | Agreements and e-signatures |
| `/pathways` | `pathwaysController` | Progression pathways and transitions |
| `/safeguarding` | `safeguardingController` | Restricted case management |
| `/documents` | `documentsController` | Uploads, verification, expiry |
| `/events` | `eventsController` | Camps, tournaments, meetings |
| `/reports` | `reportsController` | Academy reporting |
| `/education` | `educationController` | Education commitments |
| `/scholarships` | `scholarshipsController` | Scholarship administration |
| `/placements` | `placementsController` | Loan and development placements |
| `/fixtures` | `fixturesController` | Youth match fixtures |

## Cross-cutting capabilities

- Authentication via injected `TokenVerifier` (Bearer JWT).
- Club scoping via `requireClubContext` (`req.clubId`, `req.auth`).
- Permission checks via `policies/permissions.ts`.
- Guardian consent enforcement for child-data operations.
- Audit logging on access and mutation.
- Rate limiting (api / strict / upload / public application tiers).
- Idempotent mutations.
- Domain events with outbox persistence.
- Scheduled jobs (`jobs/`) for reminders, sync and maintenance.
- External integrations (`integrations/`) behind provider ports.
