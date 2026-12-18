# MATCHDAY CONTROL — matchweek navigation

MATCHDAY CONTROL is an operational readiness application for football
club matchweek managers. The visible product surface is deliberately
narrow: **Matches**, **Action Queue** and an admin-only
**Configuration** destination. Backend modules, schemas, APIs,
permission policies and the demo seeder are untouched — specialist
club-management pages are hidden from navigation, not deleted.

Source of truth: `workflows/navigation-catalog.js`.

## Destinations

| Destination | Contents | Visible to |
|---|---|---|
| Matches | Fixtures — the integrated match workspace | roles with `matchweek` access (admin, staff, coach) |
| Action Queue | Matchweek tasks, matchday checklist items and fixture-change action plans | same |
| Configuration | Club & Jira setup panel | `admin` only |

There is no sidebar and no global AI/chat panel: each destination has
exactly one section, so the top bar is the whole navigation. Every
role lands on **Matches** (`defaultLanding`).

## Matches → Fixtures (`FixtureCentre.jsx`)

One fixture, one operational plan, one change history. Three tabs:

- **Overview** — fixture details, readiness counts computed from the
  fixture's matchweek tasks (Total / Completed / Blocked / Remaining),
  an `At risk` / `Ready` / `In progress` status and department
  sign-off progress. No invented percentages or demo numbers.
- **Runbook** — `MatchweekWorkspace` (squad readiness, department
  sign-offs, preparation tasks, outstanding approvals, all scoped to
  the fixture's matchweek) plus the action plans the change-impact
  engine generated for this fixture, with owners and deadlines.
- **Changes** — `FixtureImpactReview.jsx`: the fixture's real change
  events (`sourceModule=fixture-matchweek-manager` +
  `sourceEntityId=<fixtureId>`), the assessments they produced, the
  affected departments with impact descriptions and required actions,
  and the proposed action plans. Each plan can be approved — which
  creates (or reuses, via the `matchday-action-<id>` label) a real
  Jira issue using ADF — or rejected. The saved `jiraIssueKey` and
  the issue's authoritative Jira status are shown with a browse link.

The former Team, Tactics, Preparation, Operations, Report and Records
tabs are no longer part of the workspace; their components still
exist for administrators via the module pages.

## Action Queue (`MyActions.jsx`)

Only matchday work: matchweek tasks, matchday checklist items and
fixture-change action plans (the last filtered server-side through
`action-plans?sourceModule=fixture-matchweek-manager`, which joins
through assessment → change event). Jira is fetched **only** for
issue keys that internal records explicitly link to — never the
user's whole unresolved queue.

## Configuration

`renderSettings` in `jira-global-page.jsx` is unchanged: club
bootstrap, membership and settings logic are preserved. This is also
where the Jira project/issue-type choice surfaces when approving
actions (the approve flow itself loads the user's real projects and
issue types — nothing is hardcoded).

## Backend flow

`fixt.fixture.*` outbox events are mapped to `fixture.*` change types,
persisted with `source_entity_id` = the fixture id, evaluated against
the seeded fixture impact rules, and produce an assessment +
affected-module records + action plans per event. Approving an action
plan PATCHes `jiraIssueKey` (write-once, conflict-protected); the
unique partial index on `(club_id, jira_issue_key)` prevents duplicate
links.
