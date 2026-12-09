export const migration = {
  id: "004_create_mday_emergency_procedures",
  name: "Create mday_emergency_procedures",
  up: [
    `CREATE TABLE mday_emergency_procedures (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      procedure_type text,
      document_key text,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX mday_emergency_procedures_club_idx ON mday_emergency_procedures (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS mday_emergency_procedures"],
} as const;
