# Authentication

Requests authenticate with a bearer token issued by the platform
identity provider. The `authenticate()` middleware decodes the
token into `req.auth` (principal id, club memberships, permission
claims).

`requireClubContext()` then resolves the active club for the
request and rejects calls without club membership. All repository
queries are scoped by `club_id`, so a principal can never read or
write another club's rows.
