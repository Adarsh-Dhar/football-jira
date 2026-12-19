# Atlassian integration — status

## Built and tested locally
| Phase | What | Where |
|---|---|---|
| 1 | Assignee (account id), parent coordination issue, issue links on approval; staff map API | `jira-actions.js`, `FixtureImpactReview.jsx`, `change-impact-engine/routes/jira.routes.ts`, migration 012 |
| 2 | Jira `updated/assigned/deleted` trigger -> `/forge/jira-events`; idempotent sync; Done != sign-off | `forge/jira-events-routes.ts`, `services/jira-sync.*` |
| 3 | `jira:issuePanel` "MATCHDAY Context" | `src/frontend/issue-panel/`, `GET /modules/change-impact-engine/jira/issues/:key` |
| 4 | Rovo agent + 6 read/preview actions | `manifest.yml`, `forge/rovo-routes.ts`, `services/matchday-ops-read.service.ts` |
| 5 | `rovo:mcp` re-exposing the same 6 actions; `app.rovo` metadata | `manifest.yml` |

## Not built
- Phase 6 Confluence publishing, Phase 7 Teamwork Graph connector, `rovo:skill` modules.
- Staff-map admin UI in Configuration (API exists; PUT `/jira/staff-map`).
- Action Queue columns for Jira status/assignee (fields are returned by the action-plans API).

## Before deploying
1. Replace the ngrok `remotes.baseUrl` with a stable HTTPS backend.
2. Run `npm run db:migrate` (012) and `npm run db:rls` in `modules/`.
3. `forge login && forge lint && forge deploy && forge install --upgrade` (new scopes/modules need re-consent).
4. Verify on a real site (not verifiable offline): trigger remote delivery incl. FIT without `principal`; `x-forge-oauth-system` header name for `appSystemToken`; action input delivery shape (`req.body.payload` vs body).
5. Admin must enable MCP tools for external clients.

## Readiness caveat
`get-fixture-readiness` covers change-driven actions only (`signOffsIncluded:false`). Department sign-offs are computed in the UI (`fixture-readiness.js`) and are not yet server-side.
