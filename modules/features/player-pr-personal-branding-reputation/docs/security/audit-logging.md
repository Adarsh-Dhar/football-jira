# Audit logging — player pr personal branding reputation

Mutations are recorded by `auditMutation` middleware into
`ppr_audit_logs` (actor, action, resource, club, timestamp,
request id). Reads may be recorded via `auditAccess` for
sensitive resources. The audit writer is wired by
`configurePprAccess()`.
