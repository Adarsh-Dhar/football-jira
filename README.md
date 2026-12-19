# SCOUT DESK

An Atlassian Forge app for football scouting and recruitment: a player
database and recruitment pipeline, scout assignments, structured
scouting reports, shortlists and comparisons, tracked as Jira work.

> This codebase started as MATCHDAY CONTROL (matchweek operations).
> The matchday surface was removed from the active product and all
> eleven conversion phases are implemented on the existing
> `recruitment-scouting-talent-identification` module. See
> `matchday-os/NAVIGATION.md` for the current surface.

## What works today

- **Dashboard**: scouting department overview.
- **Players**: player database and recruitment pipeline with profiles,
  scouting history and stage moves.
- **Assignments**: scout allocation and observation tasks, including
  "My assignments" scoping and Jira task creation.
- **Reports**: structured scouting evaluations with ratings,
  recommendations and confidence.
- **Shortlists**: membership management and multi-player comparison
  built from submitted scouting reports.
- **Configuration** (admin only): club, scout-account and Jira setup.
- **Scout Intelligence**: read-only Rovo agent, two skills and six MCP
  tools over the scouting data.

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
id in `matchday-os/manifest.yml`. The in-process job scheduler requires a persistent runtime — do not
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

SCOUT DESK uses dedicated scouting roles: `head_scout` runs the
workflow (players, assignments, reports, shortlists and Jira
tasks), `scout` sees only their own assignments and submits
reports, and `recruitment_director` reviews shortlists and records
the final decision. `admin` keeps full access and `staff` remains
for existing demo users. The backend permission checks are the
security boundary; the frontend only hides controls a role cannot
use.
