# Event catalogue — tactical strategy decision management

Domain events emitted by this module (30 types).

| Event key | Name |
|---|---|
| `gamePlans.created` | `tact.game_plan.created` |
| `gamePlans.updated` | `tact.game_plan.updated` |
| `gamePlans.approved` | `tact.game_plan.approved` |
| `gamePlans.rejected` | `tact.game_plan.rejected` |
| `gamePlans.archived` | `tact.game_plan.archived` |
| `formations.created` | `tact.formation.created` |
| `formations.updated` | `tact.formation.updated` |
| `formations.retired` | `tact.formation.retired` |
| `formations.reactivated` | `tact.formation.reactivated` |
| `setPieces.created` | `tact.set_piece.created` |
| `setPieces.updated` | `tact.set_piece.updated` |
| `oppositionAnalyses.created` | `tact.opposition_analysis.created` |
| `oppositionAnalyses.updated` | `tact.opposition_analysis.updated` |
| `playerRoles.created` | `tact.player_role.created` |
| `playerRoles.updated` | `tact.player_role.updated` |
| `lineups.created` | `tact.lineup.created` |
| `lineups.updated` | `tact.lineup.updated` |
| `lineups.confirmed` | `tact.lineup.confirmed` |
| `lineups.rejected` | `tact.lineup.rejected` |
| `videoSessions.created` | `tact.video_session.created` |
| `videoSessions.updated` | `tact.video_session.updated` |
| `videoSessions.held` | `tact.video_session.held` |
| `videoSessions.reopened` | `tact.video_session.reopened` |
| `decisions.created` | `tact.decision.created` |
| `decisions.updated` | `tact.decision.updated` |
| `decisions.approved` | `tact.decision.approved` |
| `decisions.rejected` | `tact.decision.rejected` |
| `decisions.superseded` | `tact.decision.superseded` |
| `decisionOptions.created` | `tact.decision_option.created` |
| `decisionOptions.updated` | `tact.decision_option.updated` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
