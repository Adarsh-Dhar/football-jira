# Audit logging — club structure hierarchy governance

Mutations are recorded by `auditMutation` middleware into
`gov_audit_logs` (actor, action, resource, club, timestamp,
request id). Reads may be recorded via `auditAccess` for
sensitive resources. The audit writer is wired by
`configureGovAccess()`.
