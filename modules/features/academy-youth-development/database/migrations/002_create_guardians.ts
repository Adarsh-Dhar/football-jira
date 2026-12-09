export const migration = {
  id: "002_create_guardians",
  name: "Create guardians",
  up: [
    `CREATE TABLE guardians (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      user_id uuid,
      first_name text NOT NULL,
      last_name text NOT NULL,
      email text,
      phone text,
      address text,
      emergency_contact boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE UNIQUE INDEX guardians_club_email_idx
      ON guardians (club_id, lower(email))
      WHERE email IS NOT NULL`,
    `CREATE INDEX guardians_club_id_idx
      ON guardians (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS guardians",
  ],
} as const;
