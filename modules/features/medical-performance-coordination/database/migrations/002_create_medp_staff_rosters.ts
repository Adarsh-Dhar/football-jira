export const migration = {
  id: "002_create_medp_staff_rosters",
  name: "Create medp_staff_rosters",
  up: [
    `CREATE TABLE medp_staff_rosters (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      shift_date date NOT NULL,
      role text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX medp_staff_rosters_club_idx ON medp_staff_rosters (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS medp_staff_rosters"],
} as const;
