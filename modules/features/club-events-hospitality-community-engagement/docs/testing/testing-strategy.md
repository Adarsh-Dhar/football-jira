# Testing strategy — club events hospitality community engagement

Three layers: unit tests (`tests/unit/`, in-memory fake SQL client,
no DB), integration tests (`tests/integration/`, real Postgres via
`db/tests/helpers.ts`, skipped without env vars) and route-security
tests asserting every route sits behind auth + permission
middleware.
