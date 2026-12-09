export const migration = {
  id: "001_create_medp_appointments",
  name: "Create medp_appointments",
  up: [
    `CREATE TABLE medp_appointments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      appointment_type text NOT NULL,
      scheduled_at timestamptz NOT NULL,
      clinician_id uuid,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX medp_appointments_club_idx ON medp_appointments (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS medp_appointments"],
} as const;
