export const migration = {
  id: "011_create_culture_recognitions",
  name: "Create culture_recognitions",
  up: [
    `CREATE TABLE culture_recognitions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      person_id uuid,
      title text NOT NULL,
      awarded_on date,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX culture_recognitions_club_idx ON culture_recognitions (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS culture_recognitions"],
} as const;
