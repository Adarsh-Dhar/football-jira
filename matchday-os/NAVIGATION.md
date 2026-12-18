# MATCHDAY OS — lightweight manager navigation

Five manager destinations — **Home, Squad, Matchday, Training, Recruitment** — plus a
global **Matchday AI** panel and a separate, role-restricted **Admin** area.
Backend modules, schemas, APIs, permission policies and the demo seeder are untouched.

Source of truth: `workflows/navigation-catalog.js`. Page registry: `pages/page-registry.js`.

## Where everything went

| Previous destination | Now |
|---|---|
| Overview / Calendar / Briefings / Reports | Home |
| Management | Admin › Departments & Dependencies (widgets already on Home) |
| Squad (+ Player 360) | Squad › Squad & Player Profiles |
| Eligibility | Squad › Availability & Eligibility, Matchday › Match Centre › Eligibility |
| Medical | Squad › Medical & Injuries |
| Player Relations | Squad › Welfare & Discipline |
| Contracts | Squad › Contracts & Registration |
| Performance | Training › Fitness, GPS & Workload; Squad › Development & Performance |
| Matchweek | Matchday › Match Centre |
| Tactics | Matchday › Tactics & Opposition |
| Club Operations | Matchday › Matchday Operations (matchday, travel, kit, catering); full hub in Admin |
| People & Academy | Squad › Academy; full page in Admin |
| Training | Training |
| Recruitment | Recruitment (6 sections) |
| Finance / Governance / Media / Administration / Intelligence | Admin (role-restricted) |
| Workspaces + Settings | Admin › Advanced Data Explorer / Club settings (admin only) |

## Removed files (no remaining references)

- `components/domain/DomainPage.jsx` (only mentioned in a comment)
- `components/domain/ResourcePanel.jsx` (only used by DomainPage)
- `components/ops/SharedOpsWorkspace.jsx`, `components/ops/shared-ops-utils.js`, `__tests__/shared-ops-utils.test.js`
- `components/navigation/Sidebar.jsx`, `components/navigation/PageRouter.jsx`
  (`PAGE_COMPONENTS` moved to `pages/page-registry.js`)

## "All records" tabs

Hidden on Squad, Matchweek, Medical, Training, Tactics, Performance and Recruitment unless the
role is in `RECORDS_TAB_ROLES` (`workflows/permissions.js`, default `["admin"]`). Structured
create/edit forms for resources outside the specialist workspaces are therefore admin-only now.
Add `"staff"` to that list to bring them back for managers.

## Hidden from managers (still available to admins)

Department Management, Dependency Engine, Change Impact, Club Structure, Ethics, Finance, HR,
Events, Internal Comms, Knowledge/SOPs, Media (x2), Player PR, Security & Risk,
Match Officials, AI automation rules.
