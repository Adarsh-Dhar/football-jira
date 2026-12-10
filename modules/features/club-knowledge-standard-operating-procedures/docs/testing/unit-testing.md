# Unit testing — club knowledge standard operating procedures

`tests/unit/` covers each service with `FakeSqlClient` — an
in-memory stand-in implementing the `SqlClient` interface —
plus `route-security.test.ts` verifying permission coverage.
Run: `node --import tsx --test "features/club-knowledge-standard-operating-procedures/tests/unit/*.test.ts"`.
