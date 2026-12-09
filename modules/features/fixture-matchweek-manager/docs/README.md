# fixture-matchweek-manager

Status: scaffold (all endpoints return 501).
Guide source: Navigation 02 - Football (Fixtures & Matchweeks).
Permission prefix: `fixt.` (restricted resources use `fixt.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Competition calendars | `/competitions` | `fixt_competitions` |  |
| Fixtures; Match postponed | `/fixtures` | `fixt_fixtures` |  |
| Matchweek planning | `/matchweeks` | `fixt_matchweeks` |  |
| Matchweek task coordination | `/matchweek-tasks` | `fixt_matchweek_tasks` |  |
| Match kickoff changes | `/kickoff-changes` | `fixt_kickoff_changes` |  |
| Squad selection | `/matchday-squads` | `fixt_matchday_squads` | restricted + approval |
| Match summaries | `/match-reports` | `fixt_match_reports` |  |

Also generated: `fixt_audit_logs`, `fixt_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
