export const migration = {
  id: "006_create_fin_invoices",
  name: "Create fin_invoices",
  up: [
    `CREATE TABLE fin_invoices (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      supplier_id uuid,
      invoice_ref text NOT NULL,
      amount numeric(14,2) NOT NULL,
      due_on date,
      status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'approved', 'paid', 'disputed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fin_invoices_club_idx ON fin_invoices (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fin_invoices"],
} as const;
