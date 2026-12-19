# Atlassian integration — status (v15 + gap-fix patch)

Legend: **Done+tested** = implemented and covered by automated tests that ran;
**Done, unverified live** = implemented, cannot be proven without a real Jira/Forge;
**Open** = not done.

## 1. Changes tab
| # | Item | Status |
|---|---|---|
| 1 | Missing / failed staff mapping warning (before and after create) | Done+tested (`jira-approval-flow.test.js`) |
| 2 | Show Jira assignee + due date | Done (UI render not covered by a component test) |
| 3 | Jira status refresh (button + 60 s auto) | Done (UI) |
| 4 | Empty Jira project list message, re-fetch on retry | Done (UI) |
| 5 | Priority lookup failure explained | Done (UI) |
| 6 | Coordination failure visible; Retry / Create-without-link | Done+tested (flow); buttons UI-only |
| 7 | Event reload after link; no duplicate coordination issue | Done+tested on real Postgres (5 parallel approvers → 1 holder) |
| 8 | Reject vs approve race | Done+tested on real Postgres (15 concurrent rounds, exactly one wins) |
| – | Unused `extractCollection` / `project` removed | Done |

## 2. Jira integration
| # | Item | Status |
|---|---|---|
| 9 | True parent/child hierarchy | **Decision needed.** Still issue *links* (type "Relates"). Hierarchy needs an epic/parent field that differs per project type; say if required. |
| 10 | Assignment reliability | Invalid/unassignable account → issue created unassigned + warning (tested with mocks). Live account/permission behaviour: unverified live |
| 11 | Priority saved | Read-back after create compares assignee/priority and warns on mismatch (tested with mocks). Live: unverified live |
| 12 | Event sync (update/assign/delete) | Done+tested on real Postgres; live delivery unverified |
| 13 | Duplicate / out-of-order events | Done+tested on real Postgres (`jira_event_at`, canonical re-read) |
| 14 | Done never bypasses sign-off | Sync code touches only the action plan (tested); Jira reopen after Done flags review. Sign-offs are UI-side today (see caveat) |
| 15 | Failed creation / retry / release | Reservation release, label-based reuse, field fallback tested with mocks; partial-failure recovery live: unverified |

## 3. Rovo and MCP
| # | Item | Status |
|---|---|---|
| 16–18 | Run agent / actions / preview against real data | **Open** (needs deployed app). Read service + readiness logic unit-tested |
| 19 | Skills `assess-fixture-change`, `review-match-readiness` | Done (SKILL.md + `rovo:skill` modules); manifest cross-refs tested; schema per Atlassian docs, `forge lint` not run |
| 20–21 | External MCP access, security | **Open** (needs live). Every route verifies the Forge token, resolves club from membership, requires `impact.action-plans.read` |
| 22 | Approval boundaries | Tested: all actions GET/read-only, none named approve/confirm/sign, prompt forbids approvals |

## 4. Not implemented
Confluence runbook publishing, Teamwork Graph connector (future, per recommendation).

## 5. Deployment
| # | Item | Status |
|---|---|---|
| 25 | Replace ngrok URL | **Open — needs your URL.** `DEPLOY_CHECK=1 npx vitest run` fails until fixed |
| 26 | Migrations 012 + 013 | Applied cleanly on a real Postgres 16 in tests; **not applied to your DB** — run `npm run db:migrate` |
| 27 | RLS | Tested: other club cannot read plans/context/staff map; cross-club write rejected |
| 28 | Backend build | `tsc --noEmit` clean |
| 29 | Frontend build | Both entries (`issue-panel`, `jira-global-page`) bundle with esbuild |
| 30 | Tests | Backend unit 1883/1883; real-Postgres integration 501/501 (incl. 12 new Jira tests); frontend vitest all pass (incl. 22 new) |
| 31–33 | `forge lint`, deploy, scopes/consent | **Open** (needs `forge login`) |
| 34 | Remote auth rejects unauthorised | Tokens verified in code; not exercised against real Forge |
| 35 | Production config | **Open** |

## Readiness caveat
`get-fixture-readiness` now covers matchweek tasks, departmental sign-offs and change-driven actions (`signOffsIncluded:true`, `matchweekTasksIncluded:true`) and returns an overall `readiness.label`.
