# Testing Strategy

## Layers

| Layer | Location | Scope |
| ----- | -------- | ----- |
| Unit | `tests/unit/` | Utils, policies, error factories, config parsing |
| Integration | `tests/integration/` | Routes + middleware + services + repositories |
| Fixtures | `tests/fixtures/` | Reusable players, guardians, teams, sessions |

## Approach

- **Errors** — assert `HttpError.status`/`code`; use
  `errors/index.ts` factories.
- **Config** — `parseEnv()` accepts a source object; test valid
  and invalid env maps without touching `process.env`.
- **Middleware** — verify each `configure*()` injection and the
  401/403 paths before service tests.
- **Routes** — supertest-style against the module router;
  controllers are `pending()` (501) until services exist, so
  route tests currently assert middleware wiring and validation.
- **Database** — migration tests run `up`/`down` against a real
  PostgreSQL once the driver lands; seed tests use
  `applySeeds()` with a test `clubId`.

## Rules

- Never commit real credentials; tests use fake env values.
- Child-data tests must respect safeguarding boundaries —
  restricted fields must not leak into responses/logs.
- Run `npm run typecheck` before considering work complete.
