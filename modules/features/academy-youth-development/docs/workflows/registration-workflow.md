# Registration Workflow

## Flow

1. **Draft** — registration created for `(player_id, season,
   category)`; unique constraint prevents duplicates.
2. **Submit** — required fields completed; missing items → 422
   `ACADEMY_REGISTRATION_INCOMPLETE`.
3. **Review** — staff checks eligibility (age group, consents,
   documents, fees) → `under_review`.
4. **Decision** — `approved` (sets `approved_by/at`) or
   `rejected` (reason required); or `withdrawn`.
5. **Renewal** — new season reuses player record; invalid
   renewal attempts → 422 `ACADEMY_REGISTRATION_INVALID_RENEWAL`.

## Rules

- Ineligible player → 422 `ACADEMY_REGISTRATION_INELIGIBLE`.
- Fee tracking: `fee_status` unpaid → paid/waived/refunded
  (Stripe integration optional).
- Approval typically gates contract generation and pathway
  entry.
