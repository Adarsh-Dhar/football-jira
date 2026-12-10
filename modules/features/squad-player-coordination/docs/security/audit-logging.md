# Audit logging — squad player coordination

Mutations are recorded by `auditMutation` middleware into
`squad_audit_logs` (actor, action, resource, club, timestamp,
request id). Reads may be recorded via `auditAccess` for
sensitive resources. The audit writer is wired by
`configureSquadAccess()`.
