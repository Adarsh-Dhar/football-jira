# Security testing — player discipline fines behaviour management

`tests/unit/route-security.test.ts` asserts every registered
route requires authentication, club context and the expected
`<prefix>.*` permission. Tenant isolation is additionally covered
by RLS integration tests in `modules/db/tests/`.
