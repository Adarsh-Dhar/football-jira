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

- **Overview** — fixture details, one unified readiness status
  (`Plan required` / `Assessing…` / `At risk` / `In progress` /
  `Ready`) computed across matchweek tasks, fixture-change action
  plans and departmental sign-offs — open impact work can never
  leave a fixture looking "Ready" — plus the departments affected by
  recorded fixture changes. No invented percentages or demo numbers.
- **Runbook** — `MatchweekWorkspace` (squad readiness, department
  sign-offs, preparation tasks, outstanding approvals, all scoped to
  the fixture's matchweek) plus the action plans the change-impact
  engine generated for this fixture, with owners and deadlines.
- **Changes** — `FixtureImpactReview.jsx`: the fixture's real change
  events (`sourceModule=fixture-matchweek-manager` +
  `sourceEntityId=<fixtureId>`), the assessments they produced, the
  affected departments with impact descriptions and required actions,
  and the proposed action plans. Each plan shows its accountable
  department (`department_key`, displayed with proper names) and a
  deadline relative to the NEW kickoff (or a `waiting` state when a
  postponement has no replacement date). Change events carry
  structured `details` (previous/new kickoff etc.) so the screen can
  show exactly what changed. Each plan can be approved — which is
  server-side locked so only one approval can create the issue, then
  creates (or reuses, via the `matchday-action-<id>` label) a real
  Jira issue using ADF — or rejected. The saved `jiraIssueKey` and
  the issue's authoritative Jira status are shown with a browse link.
  Coaches see the same information but no approve/reject controls.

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
persisted with `source_entity_id` = the fixture id and structured
`details` (previous/new kickoff and related fixture fields) on
`impact_change_events.details` (JSONB, migration 011), evaluated
against the seeded fixture impact rules, and produce an assessment +
affected-module records + action plans per event. Action plans carry
`department_key` and kickoff-relative `due_on` deadlines. Approving an
action plan takes a server-side approval lock so concurrent approvals
cannot duplicate Jira issues; the write-once `jiraIssueKey` PATCH
(conflict-protected) plus the unique partial index on
`(club_id, jira_issue_key)` prevent duplicate links.
