# Event handlers — player discipline fines behaviour management

`events/handlers/` contains the audit handler (persists security-
relevant events to the audit log) and the dispatcher that routes
outbox events to registered handlers. Handlers are idempotent —
the outbox row id is the dedup key.
