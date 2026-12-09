export const migration = {
  id: "012_create_rel_recognitions",
  name: "Create rel_recognitions",
  up: [
    `CREATE TABLE rel_recognitions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      title text NOT NULL,
      awarded_on date,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_recognitions_club_idx ON rel_recognitions (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS rel_recognitions"],
} as const;
