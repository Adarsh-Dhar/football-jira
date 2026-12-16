export const migration = {
  id: "019_enforce_invoice_currency",
  name: "Enforce invoice currency with payment-ledger backfill",
  up: [
    // Normalise legacy lowercase codes before the format check runs.
    `UPDATE fin_invoices
       SET currency = UPPER(currency)
       WHERE currency IS NOT NULL AND currency ~ '^[a-z]{3}$'`,
    `UPDATE fin_payments
       SET currency = UPPER(currency)
       WHERE currency IS NOT NULL AND currency ~ '^[a-z]{3}$'`,
    // Backfill an invoice's currency from its recorded payments,
    // but only when every recorded payment agrees on a single
    // currency. Invoices with mixed or missing payment currencies
    // stay NULL and must be reconciled against club accounting
    // records by hand - the NOT NULL step below fails loudly if any
    // remain.
    `UPDATE fin_invoices i
       SET currency = source.currency
       FROM (
         SELECT
           invoice_id,
           MIN(currency) AS currency
         FROM fin_payments
         WHERE status = 'recorded'
           AND currency IS NOT NULL
         GROUP BY invoice_id
         HAVING COUNT(DISTINCT currency) = 1
       ) source
       WHERE i.id = source.invoice_id
         AND i.currency IS NULL`,
    // Give currency-less payments the invoice's currency so the
    // payment ledger is denominationally consistent.
    `UPDATE fin_payments p
       SET currency = i.currency
       FROM fin_invoices i
       WHERE p.invoice_id = i.id
         AND p.club_id = i.club_id
         AND p.currency IS NULL
         AND i.currency IS NOT NULL`,
    // Fail the migration (and therefore the deploy) if ambiguous
    // invoices remain - an operator must reconcile them manually.
    `DO $$
     DECLARE missing int;
     BEGIN
       SELECT COUNT(*) INTO missing FROM fin_invoices WHERE currency IS NULL;
       IF missing > 0 THEN
         RAISE EXCEPTION 'fin_invoices has % row(s) without a currency; reconcile them against club accounting records, then re-run migrations', missing;
       END IF;
     END $$`,
    `ALTER TABLE fin_invoices
       ALTER COLUMN currency SET NOT NULL`,
    `ALTER TABLE fin_invoices
       ADD CONSTRAINT fin_invoices_currency_check
       CHECK (currency ~ '^[A-Z]{3}$')`,
  ],
  down: [
    `ALTER TABLE fin_invoices
       DROP CONSTRAINT IF EXISTS fin_invoices_currency_check`,
    `ALTER TABLE fin_invoices
       ALTER COLUMN currency DROP NOT NULL`,
  ],
} as const;
