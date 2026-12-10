# Unit testing — ai football operations intelligence

`tests/unit/` covers each service with `FakeSqlClient` — an
in-memory stand-in implementing the `SqlClient` interface —
plus `route-security.test.ts` verifying permission coverage.
Run: `node --import tsx --test "features/ai-football-operations-intelligence/tests/unit/*.test.ts"`.
