# Audit logging — security safety risk management

Mutations are recorded by `auditMutation` middleware into
`sec_audit_logs` (actor, action, resource, club, timestamp,
request id). Reads may be recorded via `auditAccess` for
sensitive resources. The audit writer is wired by
`configureSecAccess()`.
