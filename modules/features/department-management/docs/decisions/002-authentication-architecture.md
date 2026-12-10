# ADR 002 — Authentication architecture

**Status:** accepted

Bearer tokens issued by the platform identity provider are
decoded by `authenticate()`; club membership and permissions are
claims on the principal. `requireClubContext()` resolves the
active tenant per request.
