# SCOUT DESK — navigation

SCOUT DESK is a football scouting and recruitment application built
on the existing Recruitment & Scouting module. This file tracks the
visible product surface; source of truth is
`src/frontend/main-ui-kit/workflows/navigation-catalog.js`.

## Phase 3: six destinations

Dashboard · Players · Assignments · Reports · Shortlists · Configuration

| Destination | Page id | Renders | Backend resource (existing) |
|---|---|---|---|
| Dashboard | `scout-dashboard` | `ScoutDashboard` (read-only overview) | targets, scouting-assignments, scouting-reports, shortlists |
| Players | `recruitment` | `RecruitmentPage` -> pipeline + profile | targets (+ trials, due-diligence, approvals) |
| Assignments | `assignments` | `AssignmentsWorkspace` | scouting-assignments (My/All tabs, start/complete, notes) |
| Reports | `reports` | `ReportsWorkspace` | scouting-reports (structured evaluations, draft submit) |
| Shortlists | `shortlists` | `DepartmentPage` | shortlists (create form included) |
| Configuration | n/a (`ADMIN_AREA`) | club & Jira setup panel | n/a, admin only |

Every role lands on **Dashboard** (`defaultLanding`). Visibility uses the
existing page gates in `workflows/permissions.js`; the four new page ids
map temporarily to admin + staff until the Head Scout / Scout roles in
Phase 11. The backend remains authoritative for every request.

Pages receive `onNavigate` from `AreaShell`, which the Dashboard uses for
its "Open" links. Shortlist membership is Phase 7; Assignments and
Reports now render their dedicated workspaces (see Phase 5-6 below).

## Phase 5-6: assignments and structured reports

**Backend** (`modules/features/recruitment-scouting-talent-identification`):

- Migration `016` adds `recruit_scout_accounts` (links an `hr_staff`
  record to the authenticated user), an `in_progress` assignment status
  with `observation_note`/`completed_at`, and the structured report
  fields: nine 1-10 ratings, strengths, weaknesses, match evidence,
  recommendation, confidence, `assignment_id` and `submitted_at`.
- `GET /scouting-assignments` accepts `mine=true` and `targetId`;
  callers without the manage permission only ever see their own
  assignments, resolved server-side through their scout account.
  `POST /:id/start` lets the assigned scout (or a manager) move a task
  to `in_progress`; referenced scout/target/fixture must exist in the
  club.
- `GET /scouting-reports` accepts `targetId`/`assignmentId`; scouts see
  only their own reports, reviewers see all submitted reports plus
  their own drafts. The author is stamped from the token (clients can
  no longer send `authorId`), only the author edits a draft, a
  submitted report is locked, and `POST /:id/submit` requires a player,
  summary, recommendation, confidence and at least one rating — then
  completes the linked assignment in the same transaction. Submit now
  requires the manage permission.
- `GET/POST /scouts` (+ `/me`, `/me/link`) let a manager link a staff
  record to a user, or a scout link their own account.
- The `staff` role bundle gains the `recruit.restricted.targets.*` and
  `recruit.restricted.scouting-reports.*` grants it needs (the
  `recruit.*` wildcard never covers `restricted.*`).

**Frontend**:

- `AssignmentsWorkspace`: "My assignments" (`?mine=true`) and "All
  assignments" tabs, Start/Complete actions, inline observation notes
  and the existing create form.
- `ReportsWorkspace` + the `scouting-report-evaluation` form: the nine
  ratings, strengths/weaknesses, match evidence, recommendation,
  confidence and assignment link; drafts are editable, submit locks.
- `ScoutReportDetail` renders the structured fields; the candidate
  profile loads reports and assignments per player (`?targetId=`)
  instead of fetching every record in the club.

## Phase 4: Players

The Players screen now covers the player database requirements:

- **Profile fields** on `recruit_targets` (migration `015`): date of birth,
  nationality, preferred foot, height (cm), current league and profile /
  source URL, alongside name, position, club and provider reference. All
  nullable, so existing rows keep working. Add player and Edit player share
  one field list (`scouting-target-create` / `scouting-target-edit`).
- **Search and filters** on the board: free-text search plus position, club
  and stage. `GET /targets` also accepts `position`, `currentClub`,
  `search` (name) and `status` for other consumers.
- **Profile**: details card and source link, current stage (persisted status
  refined by linked trials / due diligence / approvals), every report for the
  player and a combined scouting history (assignments, reports, trials, due
  diligence, medical requests; medical shows no detail).
- **Stage moves**: "Move to" buttons call `PATCH /targets/:id` and only offer
  transitions the backend accepts. They and Edit player are shown to
  admin + staff (temporary Head Scout mapping until Phase 11). `rejected`
  stays terminal, as before.

## Phase 2: Players workspace

`Players` renders `RecruitmentPage` -> `RecruitmentWorkspace` ->
`RecruitmentPipeline`. The pipeline is the player database: stage
board, stage filter, and a permission-gated **Add player** button that
opens the existing `scouting-target-create` form (writes to the
`targets` resource, i.e. `recruit_targets`). Selecting a player opens
`CandidateProfile` (reports, trials, due diligence, medical, approvals).
Admins also get an "All records" tab. Richer player fields, search and
filters are Phase 4; structured reports are Phase 6.

## Phase 1: MATCHDAY removed from the active product

| Destination | Contents | Visible to |
|---|---|---|
| Players | `RecruitmentPage` (pipeline + candidate workflow) | roles with `recruitment` page access (admin, staff) |
| Configuration | Club setup panel | `admin` only |

Every role lands on **Players** (`defaultLanding`). There is no
sidebar: each destination has one section, so the top bar is the
navigation.

Removed from the active app (deleted from the frontend; recoverable
from git history): Fixture Centre, Fixture Impact Review, the matchweek
Action Queue (`MyActions`), the Matchday AI prompt component, and the
fixture-readiness / action-queue utilities. The Jira department
staff-mapping UI (`JiraStaffMapSettings`, `JiraStaffInvites`) is
unmounted but left on disk as the template for per-scout account
mapping in Phase 8. The Matchday Operations Rovo agent, its six
actions, both fixture skills and the MATCHDAY MCP module are removed
from `manifest.yml`.

Intentionally NOT removed: every backend module, migration, permission
and the fixture database (reused for scouting observations);
`modules/forge/rovo-routes.ts` (replaced in Phase 10); the Jira event
trigger and `jira-actions*.js` helpers (repurposed in Phase 8).
