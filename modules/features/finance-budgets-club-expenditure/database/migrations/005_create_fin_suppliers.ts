export const migration = {
  id: "005_create_fin_suppliers",
  name: "Create fin_suppliers",
  up: [
    `CREATE TABLE fin_suppliers (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      category text,
      contact_name text,
      contact_email text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX fin_suppliers_club_idx ON fin_suppliers (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS fin_suppliers"],
} as const;
