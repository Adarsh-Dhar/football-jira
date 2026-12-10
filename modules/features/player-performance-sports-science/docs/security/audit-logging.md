# Audit logging — player performance sports science

Mutations are recorded by `auditMutation` middleware into
`perf_audit_logs` (actor, action, resource, club, timestamp,
request id). Reads may be recorded via `auditAccess` for
sensitive resources. The audit writer is wired by
`configurePerfAccess()`.
