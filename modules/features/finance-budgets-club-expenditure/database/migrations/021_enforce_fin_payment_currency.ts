export const migration = {
  id: "021_enforce_fin_payment_currency",
  name: "Enforce fin_payments.currency with invoice-currency foreign key",
  up: [
    // Normalise legacy lowercase codes before the format check runs.
    `UPDATE fin_payments
       SET currency = UPPER(currency)
       WHERE currency IS NOT NULL AND currency ~ '^[a-z]{3}$'`,
    // Every invoice carries a mandatory currency after migration 019,
    // so any payment still missing one inherits it directly.
    `UPDATE fin_payments p
       SET currency = i.currency
       FROM fin_invoices i
       WHERE p.invoice_id = i.id
         AND p.club_id = i.club_id
         AND p.currency IS NULL`,
    // Fail the migration (and therefore the deploy) if any payment
    // still lacks a currency, carries a malformed code, or disagrees
    // with the currency of its invoice - an operator must reconcile
    // those rows against club accounting records by hand.
    `DO $$
     DECLARE ambiguous int;
     BEGIN
       SELECT COUNT(*) INTO ambiguous
       FROM fin_payments p
       JOIN fin_invoices i
         ON i.id = p.invoice_id
        AND i.club_id = p.club_id
       WHERE p.currency IS NULL
          OR p.currency !~ '^[A-Z]{3}$'
          OR p.currency IS DISTINCT FROM i.currency;
       IF ambiguous > 0 THEN
         RAISE EXCEPTION 'fin_payments has % row(s) with a missing, malformed or mismatched currency; reconcile them against club accounting records, then re-run migrations', ambiguous;
       END IF;
     END $$`,
    `ALTER TABLE fin_payments
       ALTER COLUMN currency SET NOT NULL`,
    `ALTER TABLE fin_payments
       ADD CONSTRAINT fin_payments_currency_check
       CHECK (currency ~ '^[A-Z]{3}$')`,
    // The composite key lets payments prove they are denominated in
    // the same currency as their invoice, not merely linked to it.
    `ALTER TABLE fin_invoices
       ADD CONSTRAINT fin_invoices_club_id_id_currency_key
       UNIQUE (club_id, id, currency)`,
    `ALTER TABLE fin_payments
       ADD CONSTRAINT fin_payments_invoice_currency_fk
       FOREIGN KEY (club_id, invoice_id, currency)
       REFERENCES fin_invoices (club_id, id, currency)`,
  ],
  down: [
    `ALTER TABLE fin_payments
       DROP CONSTRAINT IF EXISTS fin_payments_invoice_currency_fk`,
    `ALTER TABLE fin_invoices
       DROP CONSTRAINT IF EXISTS fin_invoices_club_id_id_currency_key`,
    `ALTER TABLE fin_payments
       DROP CONSTRAINT IF EXISTS fin_payments_currency_check`,
    `ALTER TABLE fin_payments
       ALTER COLUMN currency DROP NOT NULL`,
  ],
} as const;
