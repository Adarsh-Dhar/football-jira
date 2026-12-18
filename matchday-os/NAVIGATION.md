# MATCHDAY OS — lightweight manager navigation

Five manager destinations — **Home, Squad, Matchday, Training, Recruitment** — plus a
global **Matchday AI** panel and a separate, role-restricted **Admin** area.
Backend modules, schemas, APIs, permission policies and the demo seeder are untouched.

Source of truth: `workflows/navigation-catalog.js`. Page registry: `pages/page-registry.js`.

Each manager destination has exactly **one sidebar entry**. Everything else is reached
through contextual view switchers inside that section, profile drill-downs or tabs —
never through additional sidebar entries.

## Destination structure

| Destination | Sidebar sections | Contents |
|---|---|---|
| Home | 1 — Overview | Command centre, My Actions, calendar, briefings and reports stacked on one screen |
| Squad | 1 — Squad | Views: Squad & Player 360, Medical, Availability, Eligibility, Development, Contracts, Welfare, Discipline, Academy |
| Matchday | 1 — Match Centre | Views: Fixture workspace (integrated tabs), Matchweek workspace, Tactics, Matchday records, Eligibility |
| Training | 1 — Training & performance | Views: unified workspace (planner, sessions, drills, attendance, fitness, GPS, workload), Performance records |
| Recruitment | 1 — Recruitment pipeline | Views: Pipeline & candidates, Scouting, Targets, Trials & due diligence, Approvals, Transfers |

## Fixture Centre

`components/navigation/FixtureCentre.jsx` is the integrated match workspace. Selecting a
fixture keeps that id in component state and passes it into every child:

- **Overview** — fixture card + readiness counts (squad, tasks via matchweek, game plans)
- **Team** — `TeamSelectionBoard` (squad, availability, selection, eligibility)
- **Tactics** — `TacticalWorkspace` (formation, lineup, game plans filtered/created for the fixture)
- **Preparation** — `MatchweekWorkspace` (readiness, sign-offs, tasks, approvals)
- **Operations** — `MatchdayOperationsBoard`, `KitInventoryBoard`, `CateringWorkspace` (fixture-filtered), `TravelPlanner`
- **Report** — match reports + player match summaries for the fixture
- **Records** — the curated module records previously exposed as sidebar sections

`MatchweekWorkspace` and `TeamSelectionBoard` accept an optional controlled
`fixtureId`/`onFixtureChange` pair; standalone pages keep their internal picker.
Fixture ids are normalised to strings; fixture linkage is read from `fixtureId`
with a `fixture_id` fallback.

## Player 360

`components/player/Player360.jsx` keeps the single unified profile API call but renders
progressively: Overview, Medical, Performance, Development, Contract & Eligibility,
Welfare & Discipline, More. Permission-restricted sections still show the backend's
restricted note when opened.

## Form drafts

`components/shared/draft-store.js` preserves unsaved form values keyed by
club + user + resource + record. `FormRenderer` saves on every change, restores on
return, clears on successful submit, and asks for confirmation before discarding.
`AreaShell` no longer force-remounts sections.

## "All records" tabs

Hidden on Squad, Matchweek, Medical, Training, Tactics, Performance, Recruitment and
every `DepartmentWorkspacePage` unless the role is in `RECORDS_TAB_ROLES`
(`workflows/permissions.js`, default `["admin"]`). Structured create/edit forms for
resources outside the specialist workspaces are therefore admin-only now.
Add `"staff"` to that list to bring them back for managers.

## Hidden from managers (still available to admins)

Department Management, Dependency Engine, Change Impact, Club Structure, Ethics, Finance, HR,
Events, Internal Comms, Knowledge/SOPs, Media (x2), Player PR, Security & Risk,
Match Officials, AI automation rules.

## Removed files (no remaining references)

- `components/domain/DomainPage.jsx` (only mentioned in a comment)
- `components/domain/ResourcePanel.jsx` (only used by DomainPage)
- `components/ops/SharedOpsWorkspace.jsx`, `components/ops/shared-ops-utils.js`, `__tests__/shared-ops-utils.test.js`
- `components/navigation/Sidebar.jsx`, `components/navigation/PageRouter.jsx`
  (`PAGE_COMPONENTS` moved to `pages/page-registry.js`)
