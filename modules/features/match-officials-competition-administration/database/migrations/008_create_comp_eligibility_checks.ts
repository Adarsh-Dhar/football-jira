export const migration = {
  id: "008_create_comp_eligibility_checks",
  name: "Create comp_eligibility_checks",
  up: [
    `CREATE TABLE comp_eligibility_checks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      player_id uuid NOT NULL,
      result text,
      status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'eligible', 'ineligible')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comp_eligibility_checks_club_idx ON comp_eligibility_checks (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comp_eligibility_checks"],
} as const;
