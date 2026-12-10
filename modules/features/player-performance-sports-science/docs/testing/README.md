# Testing

- `tests/unit/fake-sql-client.ts` - in-memory `SqlClient`
  recognising the `perf_*` SQL shapes.
- `tests/unit/*.service.test.ts` - one suite per service:
  happy path, state-machine transitions, terminal-state
  locks, domain-error codes and outbox events.
- `tests/unit/route-security.test.ts` - proves every route is
  behind `authenticate()` + `requireClubContext()` and a
  `perf.*` permission guard (`isPerfPermissionGuard`).

Run: `node --import tsx --test "features/player-performance-sports-science/tests/unit/*.test.ts"`
from the `modules/` root.

`tests/integration/` and `tests/fixtures/` remain scaffolded
for DB-backed cross-module workflow tests.
