# Permissions matrix — tactical strategy decision management

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `tact.game-plans.read` |
| `Manage` | `tact.game-plans.manage` |
| `Approve` | `tact.game-plans.approve` |
| `Read` | `tact.formations.read` |
| `Manage` | `tact.formations.manage` |
| `Read` | `tact.set-pieces.read` |
| `Manage` | `tact.set-pieces.manage` |
| `Read` | `tact.opposition-analyses.read` |
| `Manage` | `tact.opposition-analyses.manage` |
| `Read` | `tact.player-roles.read` |
| `Manage` | `tact.player-roles.manage` |
| `Read` | `tact.restricted.lineups.read` |
| `Manage` | `tact.restricted.lineups.manage` |
| `Approve` | `tact.restricted.lineups.approve` |
| `Read` | `tact.video-sessions.read` |
| `Manage` | `tact.video-sessions.manage` |
| `Read` | `tact.decisions.read` |
| `Manage` | `tact.decisions.manage` |
| `Approve` | `tact.decisions.approve` |
| `Read` | `tact.decision-options.read` |
| `Manage` | `tact.decision-options.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
