# SCOUT DESK — Phases 8 & 9: Jira integration and SCOUT Context panel

## Phase 8 — Jira

Jira tasks are now created for scouting assignments instead of
fixture-change action plans.

### Backend (`modules/features/recruitment-scouting-talent-identification`)

- **Migration `019_jira_links`** adds Jira mirror columns to
  `recruit_scouting_assignments`: `jira_issue_id`, `jira_issue_key`,
  `jira_status`, `jira_status_category`, `jira_assignee_account_id`,
  `jira_due_on`, `jira_needs_review`, `jira_event_at`,
  `jira_synced_at`, plus a unique partial index on
  `(club_id, jira_issue_key)`.
- **`services/scouting-jira.service.ts`** (new):
  - `applyIssueState` — idempotent, stale-event-safe sync of
    canonical Jira state onto the linked assignment. Jira "Done"
    only sets `jira_needs_review`; it never completes the
    assignment (completion still requires a submitted report).
    Issue deletion flags review and keeps the stored link.
  - `contextForIssue` / `contextForAssignment` — panel and
    create-flow context (player, position, club, scout, fixture,
    deadline, latest submitted report).
  - `resolveScoutAccountId` — resolves the assigned scout's
    Atlassian account id server-side via
    `recruit_scout_accounts -> platform_forge_user_access`.
    No department staff-map is used.
  - `linkIssue` — persists the issue key created client-side;
    idempotent, rejects keys already linked to another assignment.
- **Routes** (`scouting-assignments.routes.ts`):
  - `GET /scouting-assignments/jira-issues/:issueKey/context`
  - `GET /scouting-assignments/:id/jira-context`
  - `POST /scouting-assignments/:id/jira-link`
- **Webhook** (`modules/forge/jira-events-routes.ts`) now tries the
  scouting-assignment sync first and falls back to the legacy
  action-plan sync for pre-conversion links.

### Frontend (`matchday-os`)

- `components/navigation/jira-actions.js`: shared
  label-dedup + create-with-field-fallback core extracted;
  new `createJiraIssueFromScoutingAssignment` with dedup label
  `scout-desk-assignment-<id>`, ADF description carrying player /
  position / club / scout / fixture / deadline, assignee account
  id, due date and optional priority.
- `components/recruitment/JiraTaskCreator.jsx` (new): project /
  issue-type / priority pickers, creates the issue via
  `requestJira` as the signed-in user, then POSTs the link.
- `AssignmentsWorkspace.jsx`: "Create Jira task" action per
  unlinked assignment; linked assignments show the Jira key,
  synced status and a review flag.

## Phase 9 — Jira issue panel (SCOUT Context)

- `issue-panel.jsx` now calls the recruitment endpoint
  `/scouting-assignments/jira-issues/:key/context` and renders:
  target player (+ profile link), position, current club, scout,
  assigned fixture, observation deadline, assignment status, Jira
  status, latest submitted report, and a review warning when the
  issue was closed/deleted in Jira.
- `issue-panel-utils.js`: `kickoffLines` replaced by
  `fixtureLabel`; tests updated.

## Verification

- `modules`: `tsc --noEmit` clean; 1,938 unit tests pass
  (12 new `scouting-jira.service` tests).
- `matchday-os`: 204 vitest tests pass; new JSX files compile.
- Migration must be applied (`npm run db:migrate`) before deploy.
