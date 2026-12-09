export const migration = {
  id: "004_create_sop_checklists",
  name: "Create sop_checklists",
  up: [
    `CREATE TABLE sop_checklists (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      context text,
      items jsonb,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sop_checklists_club_idx ON sop_checklists (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS sop_checklists"],
} as const;
