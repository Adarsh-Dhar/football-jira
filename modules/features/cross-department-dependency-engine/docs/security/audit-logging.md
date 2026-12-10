# Audit logging — cross department dependency engine

Mutations are recorded by `auditMutation` middleware into
`dep_audit_logs` (actor, action, resource, club, timestamp,
request id). Reads may be recorded via `auditAccess` for
sensitive resources. The audit writer is wired by
`configureDepAccess()`.
