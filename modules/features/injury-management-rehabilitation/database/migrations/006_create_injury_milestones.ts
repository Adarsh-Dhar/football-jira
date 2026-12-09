export const migration = {
  id: "006_create_injury_milestones",
  name: "Create injury_milestones",
  up: [
    `CREATE TABLE injury_milestones (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      injury_id uuid NOT NULL,
      title text NOT NULL,
      target_on date,
      status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'achieved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX injury_milestones_club_idx ON injury_milestones (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS injury_milestones"],
} as const;
