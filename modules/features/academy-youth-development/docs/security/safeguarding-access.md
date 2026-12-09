# Safeguarding Access

Safeguarding data is the most restricted boundary in the module.

## Enforcement

- Routes under `/safeguarding` require dedicated permissions and
  `securityConfig.safeguarding.restrictToRoles`
  (safeguarding_officer, academy_director, club_admin).
- `safeguarding_cases.restricted_details` must never appear in
  logs, list responses, exports or events payloads.
- All access (read and write) is audit-logged via
  `middleware/audit-access.ts`.

## Errors

- `safeguardingAccessDenied()` → 403
  `ACADEMY_SAFEGUARDING_ACCESS_DENIED`.
- Invalid case transitions → 422
  `ACADEMY_SAFEGUARDING_CASE_TRANSITION_INVALID`.

## Operational rules

- Case status flow: open → under_investigation → referred →
  closed → archived (enforced in service layer).
- External referrals go through designated channels; the module
  records metadata, not investigative content.
- Reports/exports involving minors require safeguarding-officer
  review.
