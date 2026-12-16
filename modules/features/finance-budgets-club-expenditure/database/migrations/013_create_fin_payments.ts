export const migration = {
  id: "013_create_fin_payments",
  name: "Create fin_payments and extend fin_invoices for payment tracking",
  up: [
    `CREATE TABLE fin_payments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      invoice_id uuid NOT NULL REFERENCES fin_invoices(id) ON DELETE RESTRICT,
      amount numeric(14,2) NOT NULL CHECK (amount > 0),
      currency text,
      paid_on date NOT NULL,
      method text NOT NULL,
      reference text,
      recorded_by uuid,
      status text NOT NULL DEFAULT 'recorded' CHECK (status IN ('recorded', 'voided')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fin_payments_club_idx ON fin_payments (club_id, invoice_id)`,
    `CREATE INDEX fin_payments_invoice_idx ON fin_payments (invoice_id, status)`,
    // Invoices now track how much has actually been paid so the
    // outstanding balance can be enforced and 'partially_paid' can
    // be derived from real payment records.
    `ALTER TABLE fin_invoices
       ADD COLUMN IF NOT EXISTS amount_paid numeric(14,2) NOT NULL DEFAULT 0`,
    `ALTER TABLE fin_invoices DROP CONSTRAINT IF EXISTS fin_invoices_status_check`,
    `ALTER TABLE fin_invoices
       ADD CONSTRAINT fin_invoices_status_check
       CHECK (status IN ('received', 'approved', 'partially_paid', 'paid', 'disputed'))`,
  ],
  down: [
    `ALTER TABLE fin_invoices DROP CONSTRAINT IF EXISTS fin_invoices_status_check`,
    `ALTER TABLE fin_invoices
       ADD CONSTRAINT fin_invoices_status_check
       CHECK (status IN ('received', 'approved', 'paid', 'disputed'))`,
    `ALTER TABLE fin_invoices DROP COLUMN IF EXISTS amount_paid`,
    `DROP TABLE IF EXISTS fin_payments`,
  ],
} as const;
