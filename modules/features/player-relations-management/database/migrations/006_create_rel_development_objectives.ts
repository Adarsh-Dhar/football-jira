export const migration = {
  id: "006_create_rel_development_objectives",
  name: "Create rel_development_objectives",
  up: [
    `CREATE TABLE rel_development_objectives (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      objective text NOT NULL,
      review_on date,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'achieved', 'dropped')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_development_objectives_club_idx ON rel_development_objectives (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS rel_development_objectives"],
} as const;
