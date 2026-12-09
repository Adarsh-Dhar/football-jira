# Database

One PostgreSQL 16 for all modules. See
`features/academy-youth-development/docs/decisions/001-database-choice.md`
for the reasoning.

## First run

```bash
cd modules
cp .env.example .env        # set DB_OWNER_PASSWORD and DB_APP_PASSWORD, then
                            # make the passwords inside the two URLs match
npm install
npm run db:start            # postgres:16, waits for the healthcheck
npm run db:migrate          # all modules + row-level security + grants
npm run db:check            # fails if any club_id table lacks enforced RLS
npm run db:seed             # reference data (add -- --club-id <uuid> for dev data)
npm run dev                 # GET /health -> {"status":"ok","database":"up"}
```

The init script (`db/init/01-roles.sh`) runs only on an **empty** volume.
If you change the passwords later: `npm run db:stop && docker volume rm
modules_pgdata`, or `ALTER ROLE` them by hand.

## Commands

| Script | What it does |
| ------ | ------------ |
| `db:start` / `db:stop` | Start or stop the container (data volume is kept) |
| `db:migrate` | Apply pending migrations, then (re)apply grants and RLS. Idempotent |
| `db:rollback [N]` | Undo the last N migrations (default 1). `-- --all` undoes everything; `-- --module <name>` limits it |
| `db:status` | Applied/pending per module; flags edited (DRIFT) and missing (ORPHAN) migrations |
| `db:check` | Audit: every table with `club_id` must have RLS enabled, forced and a policy |
| `db:rls [-- --force]` | Re-apply RLS; `--force` rebuilds policies after editing `db/rls.ts` |
| `db:seed` | Reference seeds. Dev-only seeds are skipped when `NODE_ENV=production` |
| `db:reset` | Drop and recreate the schema. Refuses in production |
| `test:db` | Integration tests against a throwaway database |

Migration order: `platform`, then the reference owners listed in
`db/registry.ts`, then all other modules alphabetically.

## Which connection is which

- `MIGRATION_DATABASE_URL` -> `matchday_owner`. Migrations, seeds, `db:*`.
- `DATABASE_URL` -> `matchday_app`. The running server. RLS applies.

## Row-level security

A request passes `requireClubContext()`, which runs the rest of the
request inside `runWithClubContext(clubId)`. The pg adapter then runs
`set_config('app.club_id', ..., true)` inside the transaction it uses,
and every policy compares `club_id` to `app_current_club_id()`.

No context means no rows: a forgotten context fails closed. The setting
is transaction-local, so a pooled connection never carries one club's id
to another request.

## Writing a migration

Add `NNN_name.ts` to the module's `database/migrations/` and register it
in that folder's `index.ts`. Keep one SQL statement per `up` entry, name
constraints explicitly (a later migration may need to drop them by name),
and give every table a `club_id uuid NOT NULL` column.

## Production

- Use managed Postgres (RDS, Cloud SQL, Neon, ...), `DATABASE_SSL=true`,
  automated backups with point-in-time recovery, and a tested restore.
- Create `matchday_app` yourself (`NOSUPERUSER NOBYPASSRLS`). The owner
  role should be `BYPASSRLS` (or a superuser) so seeds and maintenance can
  write across clubs; `db:status` warns if it is not.
- Run `npm run db:migrate` as its own deploy step, never at app startup.
- Put PgBouncer in front once there are several app instances. Use
  transaction pooling: the adapter only uses transaction-local settings.
