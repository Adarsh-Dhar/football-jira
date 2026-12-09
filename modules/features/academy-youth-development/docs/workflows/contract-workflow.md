# Contract Workflow

## Flow

1. **Draft** — contract created for a player (optionally linked
   to a registration); type/title/dates set.
2. **Approval** — internal approval recorded; missing approval
   blocks signature → 422 `ACADEMY_CONTRACT_APPROVAL_MISSING`.
3. **Signature** — sent via e-signature provider (DocuSign
   integration); `signature_envelope_id` tracked.
4. **Active** — `signed_at` set on completion; status →
   `signed`/`active`.
5. **End** — `expired` or `terminated`/`voided`.

## Rules

- Signature provider failure → 502
  `ACADEMY_CONTRACT_SIGNATURE_FAILED`.
- Guardian countersignature uses guardian access checks.
- Signed contracts emit `events/contracts.events.ts`; document
  metadata stored in `documents`.
