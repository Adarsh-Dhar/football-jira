# Audit logging — team culture social activities team bonding

Mutations are recorded by `auditMutation` middleware into
`culture_audit_logs` (actor, action, resource, club, timestamp,
request id). Reads may be recorded via `auditAccess` for
sensitive resources. The audit writer is wired by
`configureCultureAccess()`.
