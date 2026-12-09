export const migration = {
  id: "001_create_comp_competition_registrations",
  name: "Create comp_competition_registrations",
  up: [
    `CREATE TABLE comp_competition_registrations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      competition text NOT NULL,
      season text NOT NULL,
      deadline_on date,
      status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'accepted', 'rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comp_competition_registrations_club_idx ON comp_competition_registrations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comp_competition_registrations"],
} as const;
