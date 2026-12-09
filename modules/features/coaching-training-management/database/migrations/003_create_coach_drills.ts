export const migration = {
  id: "003_create_coach_drills",
  name: "Create coach_drills",
  up: [
    `CREATE TABLE coach_drills (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      category text,
      description text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX coach_drills_club_idx ON coach_drills (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS coach_drills"],
} as const;
