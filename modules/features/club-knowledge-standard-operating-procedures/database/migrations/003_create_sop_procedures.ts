export const migration = {
  id: "003_create_sop_procedures",
  name: "Create sop_procedures",
  up: [
    `CREATE TABLE sop_procedures (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      category text NOT NULL,
      owner_id uuid,
      content_ref text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sop_procedures_club_idx ON sop_procedures (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS sop_procedures"],
} as const;
