export const migration = {
  id: "007_create_medp_treatment_rooms",
  name: "Create medp_treatment_rooms",
  up: [
    `CREATE TABLE medp_treatment_rooms (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      room text NOT NULL,
      starts_at timestamptz NOT NULL,
      ends_at timestamptz NOT NULL,
      status text NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'released')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX medp_treatment_rooms_club_idx ON medp_treatment_rooms (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS medp_treatment_rooms"],
} as const;
