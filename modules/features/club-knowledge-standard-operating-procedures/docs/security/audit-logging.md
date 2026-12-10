# Audit logging — club knowledge standard operating procedures

Mutations are recorded by `auditMutation` middleware into
`sop_audit_logs` (actor, action, resource, club, timestamp,
request id). Reads may be recorded via `auditAccess` for
sensitive resources. The audit writer is wired by
`configureSopAccess()`.
