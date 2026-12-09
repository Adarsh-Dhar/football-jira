export const migration = {
  id: "004_create_culture_dietary_requirements",
  name: "Create culture_dietary_requirements",
  up: [
    `CREATE TABLE culture_dietary_requirements (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      person_id uuid NOT NULL,
      event_id uuid,
      requirement text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX culture_dietary_requirements_club_idx ON culture_dietary_requirements (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS culture_dietary_requirements"],
} as const;
