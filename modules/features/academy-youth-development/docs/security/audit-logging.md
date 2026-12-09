# Audit Logging

## What is logged

`middleware/audit-access.ts` builds `AuditRecord`s for sensitive
reads; `audit-mutation.ts` covers writes. Records persist to
`audit_logs` (migration 028) via an injected `AuditWriter`
(`configureAuditWriter()`).

Fields: `club_id`, `actor_id`, `actor_type`, `action`,
`resource_type`, `resource_id`, `outcome`, `request_id`,
`ip_address`, `user_agent`, `metadata`, `created_at`.

## Requirements

- **All safeguarding access** is audited (config flag
  `safeguardingAuditLog: true`, always on).
- Consent grants/withdrawals, contract signatures, pathway
  approvals and safeguarding case actions must be audited.
- Audit records are append-only — never update or delete them
  through the application.
- `requestId` correlation ties audit rows to HTTP requests.

## Querying

Audit data is internal-only; expose via restricted admin/reporting
endpoints, not public APIs.
