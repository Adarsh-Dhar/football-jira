export const migration = {
  id: "005_create_medp_screening_schedules",
  name: "Create medp_screening_schedules",
  up: [
    `CREATE TABLE medp_screening_schedules (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      scheduled_on date NOT NULL,
      audience text,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX medp_screening_schedules_club_idx ON medp_screening_schedules (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS medp_screening_schedules"],
} as const;
