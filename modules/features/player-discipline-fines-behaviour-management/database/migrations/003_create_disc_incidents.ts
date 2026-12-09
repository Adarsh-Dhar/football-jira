export const migration = {
  id: "003_create_disc_incidents",
  name: "Create disc_incidents",
  up: [
    `CREATE TABLE disc_incidents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      category_id uuid NOT NULL,
      occurred_on date NOT NULL,
      description text,
      status text NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'under_review', 'sanction_proposed', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX disc_incidents_club_idx ON disc_incidents (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS disc_incidents"],
} as const;
