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
| Assignments | `assignments` | `DepartmentPage` | scouting-assignments (create form included) |
| Reports | `reports` | `DepartmentPage` | scouting-reports |
| Shortlists | `shortlists` | `DepartmentPage` | shortlists (create form included) |
| Configuration | n/a (`ADMIN_AREA`) | club & Jira setup panel | n/a, admin only |

Every role lands on **Dashboard** (`defaultLanding`). Visibility uses the
existing page gates in `workflows/permissions.js`; the four new page ids
map temporarily to admin + staff until the Head Scout / Scout roles in
Phase 11. The backend remains authoritative for every request.

Pages receive `onNavigate` from `AreaShell`, which the Dashboard uses for
its "Open" links. The dedicated Assignments workspace (My Assignments,
scout-scoped lists), structured reports and shortlist membership are
Phases 5-7; these destinations currently expose the existing record
lists and forms.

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
