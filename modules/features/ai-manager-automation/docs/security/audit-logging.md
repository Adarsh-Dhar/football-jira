# Audit logging — ai manager automation

Mutations are recorded by `auditMutation` middleware into
`autom_audit_logs` (actor, action, resource, club, timestamp,
request id). Reads may be recorded via `auditAccess` for
sensitive resources. The audit writer is wired by
`configureAutomAccess()`.
