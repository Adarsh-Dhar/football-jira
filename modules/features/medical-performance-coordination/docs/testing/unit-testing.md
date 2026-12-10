# Unit testing — medical performance coordination

`tests/unit/` covers each service with `FakeSqlClient` — an
in-memory stand-in implementing the `SqlClient` interface —
plus `route-security.test.ts` verifying permission coverage.
Run: `node --import tsx --test "features/medical-performance-coordination/tests/unit/*.test.ts"`.
