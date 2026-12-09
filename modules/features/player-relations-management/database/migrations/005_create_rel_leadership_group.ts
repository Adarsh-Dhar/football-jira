export const migration = {
  id: "005_create_rel_leadership_group",
  name: "Create rel_leadership_group",
  up: [
    `CREATE TABLE rel_leadership_group (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      leadership_role text NOT NULL,
      from_on date,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_leadership_group_club_idx ON rel_leadership_group (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS rel_leadership_group"],
} as const;
