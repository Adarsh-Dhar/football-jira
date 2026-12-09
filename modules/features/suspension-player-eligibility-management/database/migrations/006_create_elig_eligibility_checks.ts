export const migration = {
  id: "006_create_elig_eligibility_checks",
  name: "Create elig_eligibility_checks",
  up: [
    `CREATE TABLE elig_eligibility_checks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      player_id uuid NOT NULL,
      result text,
      status text NOT NULL DEFAULT 'eligible' CHECK (status IN ('eligible', 'ineligible', 'warning')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX elig_eligibility_checks_club_idx ON elig_eligibility_checks (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS elig_eligibility_checks"],
} as const;
