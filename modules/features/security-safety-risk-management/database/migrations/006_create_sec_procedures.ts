export const migration = {
  id: "006_create_sec_procedures",
  name: "Create sec_procedures",
  up: [
    `CREATE TABLE sec_procedures (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      procedure_type text,
      document_key text,
      review_on date,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sec_procedures_club_idx ON sec_procedures (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS sec_procedures"],
} as const;
