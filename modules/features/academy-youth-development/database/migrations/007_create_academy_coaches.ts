export const migration = {
  id: "007_create_academy_coaches",
  name: "Create academy_coaches",
  up: [
    `CREATE TABLE academy_coaches (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      user_id uuid,
      first_name text NOT NULL,
      last_name text NOT NULL,
      email text,
      phone text,
      status text NOT NULL DEFAULT 'active',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT academy_coaches_status_check
        CHECK (status IN ('active', 'inactive', 'suspended'))
    )`,
    `CREATE INDEX academy_coaches_club_idx
      ON academy_coaches (club_id, status)`,
  ],
  down: [
    "DROP TABLE IF EXISTS academy_coaches",
  ],
} as const;
