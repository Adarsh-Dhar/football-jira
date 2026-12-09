# tactical-strategy-decision-management

Status: scaffold (all endpoints return 501).
Guide source: Navigation 02 - Football (Tactical Strategy) and 07 - Intelligence (Decision Management).
Permission prefix: `tact.` (restricted resources use `tact.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Tactical game plans | `/game-plans` | `tact_game_plans` |  + approval |
| Formation library | `/formations` | `tact_formations` |  |
| Set-piece library | `/set-pieces` | `tact_set_pieces` |  |
| Opposition analysis | `/opposition-analyses` | `tact_opposition_analyses` |  |
| Player roles per game plan | `/player-roles` | `tact_player_roles` |  |
| Provisional line-ups (restricted until announced) | `/lineups` | `tact_lineups` | restricted + approval |
| Video analysis sessions | `/video-sessions` | `tact_video_sessions` |  |
| Decision Management | `/decisions` | `tact_decisions` |  + approval |
| Options considered | `/decision-options` | `tact_decision_options` |  |

Also generated: `tact_audit_logs`, `tact_event_outbox`.

Not built: services, repositories, jobs, events, integrations, tests.
