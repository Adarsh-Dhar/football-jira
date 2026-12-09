export const migration = {
  id: "006_create_disc_appeals",
  name: "Create disc_appeals",
  up: [
    `CREATE TABLE disc_appeals (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      sanction_id uuid NOT NULL,
      grounds text NOT NULL,
      status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'upheld', 'overturned')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX disc_appeals_club_idx ON disc_appeals (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS disc_appeals"],
} as const;
