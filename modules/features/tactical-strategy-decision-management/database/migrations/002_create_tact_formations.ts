export const migration = {
  id: "002_create_tact_formations",
  name: "Create tact_formations",
  up: [
    `CREATE TABLE tact_formations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      structure text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX tact_formations_club_idx ON tact_formations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS tact_formations"],
} as const;
