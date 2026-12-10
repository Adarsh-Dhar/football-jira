# Unit testing — finance budgets club expenditure

`tests/unit/` covers each service with `FakeSqlClient` — an
in-memory stand-in implementing the `SqlClient` interface —
plus `route-security.test.ts` verifying permission coverage.
Run: `node --import tsx --test "features/finance-budgets-club-expenditure/tests/unit/*.test.ts"`.
