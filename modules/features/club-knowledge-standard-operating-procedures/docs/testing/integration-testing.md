# Integration testing — club knowledge standard operating procedures

`tests/integration/` runs against real Postgres created per suite
by `createTestDatabase()` (owner + app role, RLS enforced).
Requires `TEST_ADMIN_DATABASE_URL` and `DATABASE_URL`; suites skip
otherwise. The schema smoke test verifies all migrations apply
and every domain table accepts writes.
