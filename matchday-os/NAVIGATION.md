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
| Shortlists | `shortlists` | `ShortlistsWorkspace` | shortlists, shortlist members, scouting-reports (comparison) |
| Configuration | n/a (`ADMIN_AREA`) | club & Jira setup panel | n/a, admin only |

Every role lands on **Dashboard** (`defaultLanding`). Visibility uses the
page gates in `workflows/permissions.js`: the scouting roles
(`head_scout`, `scout`, `recruitment_director`) map to the destinations
their backend bundles support, alongside admin and staff. The backend
remains authoritative for every request.

Pages receive `onNavigate` from `AreaShell`, which the Dashboard uses for
its "Open" links. Shortlist membership and comparison are Phase 7 (below); Assignments and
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
  admin, staff and head scout. `rejected` stays terminal, as before.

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
`modules/forge/rovo-routes.ts` (repurposed into the Scout Intelligence
endpoints in Phase 10); the Jira event
trigger and `jira-actions*.js` helpers (repurposed in Phase 8).

## Phase 7: shortlist membership and player comparison

**Backend** (`recruitment-scouting-talent-identification`):

- Migration `018` adds `recruit_shortlist_targets` (the junction between a
  shortlist and a player) with a unique `(shortlist_id, target_id)` and
  composite `(club_id, id)` foreign keys, so a membership can never join
  records of two clubs. It also adds the `(club_id, id)` unique keys on
  `recruit_shortlists` and `recruit_targets` those foreign keys need.
  Deleting a shortlist or a player removes its memberships.
- `GET /shortlists?position=` filters shortlists by position (case-insensitive,
  exact).
- `GET /shortlists/:id/targets[?position=]` lists members with player details.
- `POST /shortlists/:id/targets` `{ targetId, note? }` adds a player (201), or
  returns the existing membership (200) if already on the list. Open
  shortlists only (409 once closed). Needs `recruit.shortlists.manage` and
  `recruit.restricted.targets.read`.
- `DELETE /shortlists/:id/targets/:targetId` removes a player (open only).
- `GET /shortlists/:id/compare[?targetIds=a,b,c]` compares 2 to 6 members
  (default: all members). Every figure is derived from SUBMITTED scouting
  reports: per-attribute average/min/max/spread, recommendation tallies,
  a `conflict` flag (recommend vs do-not-recommend, or a 3+ point spread)
  and each scout's report. Drafts never appear. Reviewers (report manage
  permission) see every scout's reports; anyone else sees only their own and
  `allScoutsIncluded` is `false`. Needs shortlists read + targets read +
  scouting-reports read.
- Events `recruit.shortlists.target_added` / `target_removed` go to the outbox.
- Adding a player to a shortlist does not change their recruitment stage.

**Frontend**: `ShortlistsWorkspace` (position/status filters, create, open a
shortlist, add/remove players, tick 2 to 6 players, compare) with pure helpers
in `components/recruitment/shortlist-utils.js`.

## Phase 10: Scout Intelligence (Rovo and MCP)

**Backend**:

- `services/scout-intelligence.service.ts` - six read-only functions over the
  recruitment repositories (`listTargets`, `getPlayerProfile`,
  `listAssignments`, `getScoutingReports`, `comparePlayers`,
  `getPipelineSummary`). Every response is an explicit allow-list: medical
  requests, due-diligence records, approvals and contract/financial terms are
  never selected. Reports are submitted-only; callers without the report
  manage grant see only their own, and non-managers see only their own
  assignments (same scoping as the Assignments screen).
- `modules/forge/rovo-routes.ts` - six authenticated GET routes under
  `/forge/rovo/` (scouting-targets, player-profile, assignments,
  scouting-reports, compare-players, pipeline-summary). FIT auth + club
  isolation; all need targets+reports read, compare also needs shortlists
  read. Non-production also accepts `MCP_INTERNAL_TOKEN` so the MCP tools
  can call them.
- `modules/mcp/server.ts` - `scout_health` plus the six scouting tools
  (`list_scouting_targets`, `get_player_profile`, `list_assignments`,
  `get_scouting_reports`, `compare_players`, `get_recruitment_pipeline`),
  all GET proxies into the rovo routes. Server name is `scout-desk`.

**Forge app** (`matchday-os`):

- Six `action` modules (all GET), two `rovo:skill` entries
  (`evaluate-player`, `prepare-recruitment-recommendation`), one
  `rovo:agent` (Scout Intelligence - read-only, recommends only, never
  discusses medical or confidential data) and the `rovo:mcp` module.
- `app.rovo` tag `sd` with scouting keywords.

## Phase 8-9: Jira task sync and SCOUT Context panel

**Backend**:

- Migration `019` adds Jira mirror columns to
  `recruit_scouting_assignments` (`jira_issue_key`, status, assignee,
  due date, review flag, sync timestamp) with a unique
  `(club_id, jira_issue_key)` index.
- `services/scouting-jira.service.ts` applies canonical Jira state
  idempotently: Jira "Done" only flags `jira_needs_review`, it never
  completes the assignment (a submitted report still does that).
  Scout assignees resolve server-side via `recruit_scout_accounts`.
- Routes: `GET /scouting-assignments/jira-issues/:issueKey/context`,
  `GET /scouting-assignments/:id/jira-context`,
  `POST /scouting-assignments/:id/jira-link`. The Jira event webhook
  tries the scouting sync first, then falls back to legacy action
  plans.

**Frontend**:

- `AssignmentsWorkspace`: "Create Jira task" per unlinked assignment
  (`JiraTaskCreator` with project/issue-type/priority pickers, issue
  created via `requestJira` as the signed-in user, then linked);
  linked rows show the Jira key, synced status and review flag.
- `issue-panel.jsx` renders SCOUT Context for a Jira issue: player,
  position, club, scout, fixture, deadline, latest submitted report
  and a review warning when the issue closed or was deleted.

## Phase 11: scout roles

Three club roles join admin and staff: `head_scout`, `scout` and
`recruitment_director`, each with its own backend permission bundle.

- **Page gates** (`workflows/permissions.js`): all three see
  Dashboard and Players; `scout` and `head_scout` also see
  Assignments and Reports; `head_scout` and `recruitment_director`
  see Shortlists. Configuration stays admin-only.
- **Action gates**: head scout manages targets and raises approvals;
  only admin and the recruitment director approve them. Scouts hold
  no `.manage` grants and no medical-request access.
- Scout accounts link an `hr_staff` record to a login via
  `/scouts/me/link` (or a manager via `/scouts`), which is what the
  Jira assignee resolution and the "mine" assignment scoping use.
