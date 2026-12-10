# Audit logging — club events hospitality community engagement

Mutations are recorded by `auditMutation` middleware into
`cevent_audit_logs` (actor, action, resource, club, timestamp,
request id). Reads may be recorded via `auditAccess` for
sensitive resources. The audit writer is wired by
`configureCeventAccess()`.
