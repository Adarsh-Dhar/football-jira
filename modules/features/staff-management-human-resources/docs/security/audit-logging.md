# Audit logging — staff management human resources

Mutations are recorded by `auditMutation` middleware into
`hr_audit_logs` (actor, action, resource, club, timestamp,
request id). Reads may be recorded via `auditAccess` for
sensitive resources. The audit writer is wired by
`configureHrAccess()`.
