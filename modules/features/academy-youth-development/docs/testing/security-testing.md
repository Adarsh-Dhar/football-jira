# Security Testing

## Focus areas

- **AuthN/AuthZ** — missing/expired tokens, cross-club access,
  guardian accessing unrelated players, permission escalation.
- **Consent** — operations blocked without active consent;
  expired/withdrawn consent rejected.
- **Safeguarding** — restricted endpoints deny staff without the
  safeguarding role; `restricted_details` absent from logs,
  events and list responses.
- **Uploads** — oversize/MIME spoofing rejected
  (`validate-upload.ts`, `storageConfig.limits`).
- **Webhooks** — invalid signatures rejected before processing.
- **Injection** — parameterised queries only via `SqlClient`;
  zod validation on all inputs.
- **Data exposure** — error responses never include internals;
  log redaction paths verified.

## Method

- Negative tests for every permission in
  `policies/permissions.ts`.
- Fuzz boundary values (pagination limits, file sizes, date
  ranges).
- Review `audit_logs` writes for sensitive operations.
