export const migration = {
  id: "008_create_culture_celebrations",
  name: "Create culture_celebrations",
  up: [
    `CREATE TABLE culture_celebrations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      celebration_type text NOT NULL,
      occurs_on date,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'done')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX culture_celebrations_club_idx ON culture_celebrations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS culture_celebrations"],
} as const;
