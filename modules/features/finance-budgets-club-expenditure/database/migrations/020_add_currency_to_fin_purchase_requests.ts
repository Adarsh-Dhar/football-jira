export const migration = {
  id: "020_add_currency_to_fin_purchase_requests",
  name: "Add currency to fin_purchase_requests with budget backfill",
  up: [
    // Purchase requests are denominated either explicitly or via
    // their linked budget. The column stays nullable for legacy rows
    // that have neither - they surface on the finance dashboard as
    // needing reconciliation rather than being summed into an
    // unknown-currency total.
    `ALTER TABLE fin_purchase_requests
       ADD COLUMN IF NOT EXISTS currency text`,
    `ALTER TABLE fin_purchase_requests
       ADD CONSTRAINT fin_purchase_requests_currency_check
       CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$')`,
    `UPDATE fin_purchase_requests pr
       SET currency = UPPER(b.currency)
       FROM fin_budgets b
       WHERE pr.budget_id = b.id
         AND pr.club_id = b.club_id
         AND pr.currency IS NULL
         AND b.currency ~* '^[a-z]{3}$'`,
  ],
  down: [
    `ALTER TABLE fin_purchase_requests
       DROP CONSTRAINT IF EXISTS fin_purchase_requests_currency_check`,
    `ALTER TABLE fin_purchase_requests DROP COLUMN IF EXISTS currency`,
  ],
} as const;
