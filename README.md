# MATCHDAY CONTROL

An Atlassian Forge app for professional football club matchweek
operations. When a fixture changes — a kickoff time moves, a match is
postponed — MATCHDAY CONTROL detects the change, assesses its impact
across the club's departments, and turns approved follow-up work into
real Jira issues that stay linked to the fixture.

## What it does

- **Matches → Fixtures**: one integrated workspace per fixture —
  overview, matchweek runbook (squad readiness, department sign-offs,
  preparation tasks, approvals), and a **Changes** tab showing exactly
  what changed (previous vs new kickoff), which departments are
  affected, and the action plans generated for each change.
- **Action Queue**: every open matchday task — matchweek tasks,
  matchday checklist items and fixture-change action plans — in one
  place. Approving an action plan creates (or reuses) a Jira issue in
  the project and issue type you choose, and the issue key is stored
  on the plan so the link survives reloads.
- **Configuration** (admin only): club & Jira setup.

Fixture changes flow through a transactional outbox: the
fixture-matchweek-manager writes `fixt.fixture.*` events, the
change-impact-engine consumes them, evaluates seeded impact rules, and
produces an assessment + affected departments + action plans with
department ownership and kickoff-relative deadlines.

## Repository layout

- `matchday-os/` — the Forge app (UI Kit frontend + `manifest.yml`).
- `modules/` — the Express/TypeScript backend the Forge Remote calls.
  Contains all feature modules, migrations, seeds and tests.

## Backend setup (`modules/`)

```bash
cd modules
npm ci
cp .env.example .env   # fill in DATABASE_URL, MIGRATION_DATABASE_URL, FORGE_APP_ID, CLUB_ID
npm run db:migrate
npm run db:seed -- --club-id "$CLUB_ID"
npm run dev            # or: npm run build && npm start
```

The backend must be reachable over public HTTPS — the Forge manifest's
`remotes[].baseUrl` points at it, and `FORGE_APP_ID` must match the app
id in `matchday-os/manifest.yml`. The in-process job scheduler (which
runs the fixture outbox worker) requires a persistent runtime — do not
deploy to a scale-to-zero host.

Useful commands:

```bash
npm run typecheck
npm test
npm run test:db        # needs TEST_ADMIN_DATABASE_URL
npm run db:migrate
npm run db:status -- --verbose
npm run db:check
```

## Forge app (`matchday-os/`)

```bash
cd matchday-os
npm ci
npx forge lint
npx forge deploy --non-interactive -e development
# upgrade an existing install after scope/manifest changes:
npx forge install --non-interactive --upgrade --site <site> --product jira --environment development
```

## Roles

| Role  | Changes tab | Approve / reject actions | Jira issue creation |
| ----- | ----------- | ------------------------ | ------------------- |
| Admin | yes         | yes                      | yes                 |
| Staff | yes         | yes                      | yes                 |
| Coach | yes (read)  | no — view only           | no                  |

The backend permission checks are the security boundary; the frontend
only hides controls a role cannot use.
