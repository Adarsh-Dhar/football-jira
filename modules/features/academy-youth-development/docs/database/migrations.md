# Migrations

## Layout

`database/migrations/` contains 30 ordered migration modules
(`001_…` through `030_…`) plus `index.ts`, which exports the
ordered `migrations` array.

Each migration exports:

```ts
{
  id: string;      // stable identifier
  name: string;
  up: string[];    // SQL statements, applied in order
  down: string[];  // rollback statements, reverse order
}
```

## Runner contract (planned)

A migration runner (jobs/ or a CLI script — not yet implemented)
must:

1. Track applied migration ids in a `schema_migrations` table.
2. Apply each pending migration's `up` statements inside a
   transaction.
3. Record the id only after success.
4. Support `down` for the most recent migration during
   development only.

## Writing new migrations

- Next id is `031_*`; never edit an applied migration — add a new
  one.
- Every club-owned table needs `club_id uuid NOT NULL` and an
  index on it.
- Add `CHECK` constraints for status enums; prefer text + check
  over native enums for easier evolution.
- Keep `down` accurate; test it in development.

## Seeds

`database/seeds/` holds reference-data seeds applied by
`applySeeds()`. Reference seeds are environment-safe; the
`development` seed only emits statements for development/test
with an explicit `clubId`.
