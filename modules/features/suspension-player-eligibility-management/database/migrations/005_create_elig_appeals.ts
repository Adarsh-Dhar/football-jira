export const migration = {
  id: "005_create_elig_appeals",
  name: "Create elig_appeals",
  up: [
    `CREATE TABLE elig_appeals (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      suspension_id uuid NOT NULL,
      deadline_on date,
      filed_on date,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'upheld', 'rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX elig_appeals_club_idx ON elig_appeals (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS elig_appeals"],
} as const;
