export const migration = {
  id: "007_create_culture_birthdays",
  name: "Create culture_birthdays",
  up: [
    `CREATE TABLE culture_birthdays (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      person_name text NOT NULL,
      birthday date NOT NULL,
      person_id uuid,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX culture_birthdays_club_idx ON culture_birthdays (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS culture_birthdays"],
} as const;
