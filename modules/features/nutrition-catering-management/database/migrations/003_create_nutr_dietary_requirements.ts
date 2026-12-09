export const migration = {
  id: "003_create_nutr_dietary_requirements",
  name: "Create nutr_dietary_requirements",
  up: [
    `CREATE TABLE nutr_dietary_requirements (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      person_id uuid NOT NULL,
      requirement_type text NOT NULL,
      notes text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX nutr_dietary_requirements_club_idx ON nutr_dietary_requirements (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS nutr_dietary_requirements"],
} as const;
