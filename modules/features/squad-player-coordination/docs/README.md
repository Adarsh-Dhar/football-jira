# squad-player-coordination

Status: scaffold (all endpoints return 501).
Guide source: Navigation 02 - Football (Squad & Players).
Permission prefix: `squad.` (restricted resources use `squad.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Player profiles | `/players` | `squad_players` |  |
| First team, age-group squads | `/squads` | `squad_squads` |  |
| Squad membership | `/memberships` | `squad_memberships` |  |
| Authorised availability (from Injury/Eligibility) | `/availability` | `squad_availability` |  |
| Squad selection | `/selections` | `squad_selections` |  + approval |
| New Player Onboarding workflow tasks | `/onboarding-tasks` | `squad_onboarding_tasks` |  |
| Personal schedules | `/calendars` | `squad_calendars` |  |
| Emergency contacts | `/emergency-contacts` | `squad_emergency_contacts` | restricted |

Also generated: `squad_audit_logs`, `squad_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
