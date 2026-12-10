# Unit testing — recruitment scouting talent identification

`tests/unit/` covers each service with `FakeSqlClient` — an
in-memory stand-in implementing the `SqlClient` interface —
plus `route-security.test.ts` verifying permission coverage.
Run: `node --import tsx --test "features/recruitment-scouting-talent-identification/tests/unit/*.test.ts"`.
