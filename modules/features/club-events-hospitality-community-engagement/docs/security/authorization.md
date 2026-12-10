# Authorization model — club events hospitality community engagement

Three layers:

1. **Authentication** — `authenticate()` rejects anonymous calls.
2. **Club context** — `requireClubContext()` scopes every request
   to a tenant; repositories filter by `club_id`.
3. **Permissions** — `requirePermission(Permission.X)` checks the
   principal's claims per endpoint (see `permissions-matrix.md`).

`configureCeventAccess()` registers the
DB-backed audit writer at startup.
