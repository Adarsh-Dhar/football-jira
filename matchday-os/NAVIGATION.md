# MATCHDAY OS — navigation consolidation

Seven top-level tabs + 18-link sidebar + Workspaces explorer are replaced by
**six destinations** (Overview, First Team, Players, Recruitment, Club
Operations, Club Office), a Settings menu, global search and a docked
Matchday Manager AI panel. Backend, schemas, APIs and permissions are untouched.

Source of truth: `src/frontend/main-ui-kit/workflows/navigation-catalog.js`.

## Before → after

| Before | After |
|---|---|
| Overview / Calendar / Briefings / Reports tabs | Overview › Command Centre / Calendar / Briefings / Reports & Insights |
| Club pages › Management | Overview › Departments & Dependencies |
| Club pages › Intelligence | Overview › Intelligence & Season Plan (+ AI panel) |
| Squad, Eligibility | First Team › Squad (views: Squad management / Eligibility) |
| Matchweek | First Team › Matchweek (views: Fixture Centre / Matchweek / Eligibility) |
| Training, Tactics, Performance | First Team › Training / Tactics / Performance |
| Medical | Players › Medical & Rehabilitation |
| Player Relations | Players › Welfare & Relations + Players › Discipline |
| Contracts | Players › Contracts & Registration (+ Recruitment › Transfer Pipeline) |
| Squad › Player 360 | Players › Player Profiles |
| Recruitment | Recruitment › Overview + 8 focused sections |
| Club Operations | Club Operations › Operations Hub + 6 focused sections |
| People & Academy | Club Office › People & HR + Academy |
| Finance, Governance, Media, Administration | Club Office › Finance / Governance & Compliance / Commercial & Media / Administration |
| Events & hospitality module (Explorer only) | Club Office › Commercial & Media › Events & hospitality |
| Workspaces tab | Settings › Advanced Data Explorer (admin/staff) |
| Settings tab | Settings › Club settings |

## Known limits

- Switching sections unmounts the previous section, so unsaved form state inside a
  section is reset (area/section/view selection is preserved).
- Some resources appear in two places by design (e.g. eligibility, transfers); both read
  the same records.
- Fixture Centre counts rely on rows exposing `fixtureId`; otherwise the row shows 0.
- Jira-linked work items are not yet in My Actions.
- Search sends `search=` to list endpoints and also filters locally; endpoints that ignore
  the param only match within the first 50 rows.
