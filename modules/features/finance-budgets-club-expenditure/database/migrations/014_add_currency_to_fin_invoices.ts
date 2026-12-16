export const migration = {
  id: "014_add_currency_to_fin_invoices",
  name: "Add currency to fin_invoices",
  up: [
    `ALTER TABLE fin_invoices
       ADD COLUMN IF NOT EXISTS currency text`,
  ],
  down: [
    `ALTER TABLE fin_invoices DROP COLUMN IF EXISTS currency`,
  ],
} as const;
