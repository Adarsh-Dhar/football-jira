# Unit testing — team culture social activities team bonding

`tests/unit/` covers each service with `FakeSqlClient` — an
in-memory stand-in implementing the `SqlClient` interface —
plus `route-security.test.ts` verifying permission coverage.
Run: `node --import tsx --test "features/team-culture-social-activities-team-bonding/tests/unit/*.test.ts"`.
