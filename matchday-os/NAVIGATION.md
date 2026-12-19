# SCOUT DESK — navigation

SCOUT DESK is a football scouting and recruitment application built
on the existing Recruitment & Scouting module. This file tracks the
visible product surface; source of truth is
`src/frontend/main-ui-kit/workflows/navigation-catalog.js`.

## Phase 2 (current): Players workspace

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

## Phase 3 target (six destinations)

Dashboard · Players · Assignments · Reports · Shortlists · Configuration
