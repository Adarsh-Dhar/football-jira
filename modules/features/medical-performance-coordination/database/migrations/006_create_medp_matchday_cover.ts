export const migration = {
  id: "006_create_medp_matchday_cover",
  name: "Create medp_matchday_cover",
  up: [
    `CREATE TABLE medp_matchday_cover (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      staff_id uuid,
      coverage_type text NOT NULL,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX medp_matchday_cover_club_idx ON medp_matchday_cover (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS medp_matchday_cover"],
} as const;
