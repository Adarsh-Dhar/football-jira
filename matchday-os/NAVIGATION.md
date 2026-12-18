# MATCHDAY OS — lightweight manager navigation

Five manager destinations — **Home, Squad, Matchday, Training, Recruitment** — plus a
global **Matchday AI** panel and a separate, role-restricted **Admin** area.
Backend modules, schemas, APIs, permission policies and the demo seeder are untouched.

Source of truth: `workflows/navigation-catalog.js`. Page registry: `pages/page-registry.js`.

Each manager destination has exactly **one sidebar entry** and, for ordinary
managers, exactly **one principal view**. Specialist queues that used to be sibling
views remain reachable only for admins and the role that owns them (via view-level
`allowedRoles`); generic record browsing is administrator-only everywhere.

## Destination structure

| Destination | Manager view | Also visible to |
|---|---|---|
| Home | Overview (command centre + My Actions + calendar + briefings + reports) | all roles |
| Squad | Squad & Player 360 | admins also see Medical, Contracts, Welfare, Eligibility views; medical role sees Medical; finance sees Contracts |
| Matchday | Fixture Centre (integrated fixture workspace) | admins also see Matchweek and Tactics pages |
| Training | Training & performance (three groups) | admins also see Performance records |
| Recruitment | Recruitment pipeline + CandidateProfile | admins also get the page's All records tab |

## Squad

`SquadPage` = depth-chart board (positional filters, squad groups, availability
indicators, player search) + `Player360`. Player 360 uses progressive disclosure:
Overview, Medical, Performance, Development, Contract & Eligibility, Welfare &
Discipline, More — permission-restricted sections still enforce backend checks.
Team-level injury/availability alerts are summarised on the squad board.

## Matchday

`FixtureCentre.jsx` is the single Matchday workspace. One fixture keeps its id
through every tab: Overview, Team, Tactics, Preparation, Operations, Report — plus
an administrator-only Records tab.

- `MatchweekWorkspace` and `TeamSelectionBoard` accept a controlled
  `fixtureId`/`onFixtureChange` pair; standalone pages keep their internal picker.
- Fixture ids are normalised to strings; linkage reads `fixtureId` with a
  `fixture_id` fallback.
- `TravelPlanner` accepts an optional `fixture`/`fixtureId`. Trips can be
  formally linked via `logi_trips.fixture_id` (set through the trip form's
  "Linked fixture" field); unlinked trips fall back to INFERENCE by departure
  date (≤4 days before kickoff) or opponent name, and each row is labelled
  `linked`/`inferred`. Disruptions/documents follow the matched trips. While
  the fixture object is still loading — or cannot be found — the panel shows
  no travel records rather than falling back to club-wide trips.
  Without a fixture it stays club-wide for the operations hub.

## Training

`TrainingWorkspace.jsx` organises the toolkit into three groups — **Plan**
(sessions, drill library), **Attendance** (register), **Fitness & Performance**
(workload, GPS import, athlete mapping, fitness testing). All components reused;
nothing deleted.

## Recruitment

One pipeline with stage filters. The default "All stages" view is a compact
single-column list grouped by effective stage (empty stages omitted); the
stage filter narrows to one flat list. Effective stages: Discovered →
Monitoring → Shortlisted → Trial → Due diligence → Approval → Signed, plus
Rejected. Trial, due-diligence and approval positions are derived from linked
records. `CandidateProfile.jsx` covers reports, trials, due diligence, medical
requests, approvals and signed-player linking.
Global search and My Actions deep-link into a candidate via `targetId` context.

## My Actions + Jira

Internal action sources are unchanged. Additionally, `jira-actions.js` fetches the
signed-in user's real open Jira issues via `requestJira` (`read:jira-work` scope),
plus any issues explicitly linked from MATCHDAY records (`key in (...)`), shows
key/title/assignee/due/status with a browse link, and skips issues already
represented by an internal record's `jiraKey`. Internal rows whose `jiraKey`
resolves are enriched with Jira's authoritative assignee, due date and status
(`Jira: <status>` plus a Jira link); the record's own status badge is preserved.
Requires the new scope — redeploy AND reinstall after pulling (major version
upgrade).

## Form drafts

`components/shared/draft-store.js` preserves unsaved form values keyed by
club + user + resource + record (in-memory only — drafts do NOT survive a full
webview reload). `FormRenderer` auto-saves on change, restores on return, clears on
successful submit, and Close/Cancel/Discard now behave consistently: leaving with
unsaved changes offers "Close and keep draft", "Keep editing" or "Discard changes";
only "Discard changes" clears the draft.

## "All records" tabs

Hidden unless the role is in `RECORDS_TAB_ROLES` (`workflows/permissions.js`,
default `["admin"]`) — applied in `DepartmentWorkspacePage`, `SquadPage`,
`RecruitmentPage`, `PerformancePage`, `MatchweekPage`, `TacticalPage`,
`MedicalPage`, `TrainingPage` and the Fixture Centre Records tab.
