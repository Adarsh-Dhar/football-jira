export const migration = {
  id: "004_create_welf_counselling_appointments",
  name: "Create welf_counselling_appointments",
  up: [
    `CREATE TABLE welf_counselling_appointments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      scheduled_at timestamptz NOT NULL,
      provider_ref text,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'attended', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX welf_counselling_appointments_club_idx ON welf_counselling_appointments (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS welf_counselling_appointments"],
} as const;
