# MATCHDAY CONTROL — Forge UI

This document describes the current Forge UI Kit frontend in
`matchday-os/src/frontend/main-ui-kit`. It replaces the earlier
"patch" notes that described the old eight-area, 40-module interface —
that surface no longer exists in navigation.

## Product surface

The app has exactly three destinations (see `NAVIGATION.md` and
`workflows/navigation-catalog.js`):

- **Matches → Fixtures** — `components/navigation/FixtureCentre.jsx`:
  the integrated match workspace (Overview / Runbook / Changes tabs).
- **Action Queue** — `components/navigation/MyActions.jsx`: matchweek
  tasks, matchday checklist items and fixture-change action plans.
- **Configuration** — admin-only club & Jira setup panel rendered by
  `jira-global-page.jsx`.

Specialist club-management pages still exist under `pages/` and remain
reachable by their backend permissions, but they are hidden from
navigation.

## Frontend files

- `jira-global-page.jsx` — the single `jira:globalPage` entry. Handles
  Forge bootstrap (`/forge/bootstrap`), club selection/switching,
  club provisioning and invitations, and renders `AreaShell`.
- `components/navigation/AreaShell.jsx` — top-bar navigation over the
  three destinations.
- `components/navigation/FixtureCentre.jsx` — fixture workspace,
  unified readiness calculation, department sign-offs, embedded
  `FixtureImpactReview`.
- `components/navigation/FixtureImpactReview.jsx` — change events with
  structured details (previous/new kickoff), affected departments,
  action plans with department ownership, deadlines and Jira approval
  flow.
- `components/navigation/jira-actions.js` — Jira helpers: project
  loading, per-project issue-type loading (`/rest/api/3/issuetype/project`),
  issue creation with ADF, and label-based issue reuse.
- `components/shared/departments.js` — shared department display names.
- `api.js` — authenticated `apiRequest` wrapper (Forge invocation
  token + club context headers).

## Manifest modules

`matchday-os/manifest.yml` declares only:

- `jira:globalPage` → `main-ui-kit/entry`
- `endpoint` → the Express backend remote
- scopes: `read:jira-work`, `write:jira-work`

The previous `jira:issuePanel` and `jira:adminPage` (Documents) modules
were removed for this submission — there is no generic issue panel or
documents admin page.

## Data flow

1. Fixture changes are written by the fixture-matchweek-manager and
   emitted as `fixt.fixture.*` outbox events.
2. The change-impact-engine consumes them, stores structured change
   `details` (previous/new kickoff etc.) on `impact_change_events`,
   evaluates impact rules and creates assessments, affected modules
   and action plans (`department_key`, kickoff-relative `due_on`,
   `waiting` status when no new fixture date exists).
3. The frontend reads change events, assessments and action plans via
   `/modules/change-impact-engine/*` and renders them in the Changes
   tab.
4. Approving an action plan is server-side locked so only one approval
   can create the Jira issue; the resulting `jiraIssueKey` is persisted
   and displayed with its live Jira status.

## Validation

```bash
cd matchday-os
npm ci
npm test                 # vitest frontend tests
npx esbuild src/frontend/main-ui-kit/jira-global-page.jsx --loader:.jsx=jsx --outfile=/dev/null
npx forge lint
npx forge deploy --non-interactive -e development
```

Deployment and manual end-to-end verification against a real Jira site
are required before submission; see the root `README.md`.
