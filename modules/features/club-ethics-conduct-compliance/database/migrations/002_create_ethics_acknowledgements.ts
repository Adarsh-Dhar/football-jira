export const migration = {
  id: "002_create_ethics_acknowledgements",
  name: "Create ethics_acknowledgements",
  up: [
    `CREATE TABLE ethics_acknowledgements (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      policy_id uuid NOT NULL,
      person_id uuid NOT NULL,
      acknowledged_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ethics_acknowledgements_club_idx ON ethics_acknowledgements (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS ethics_acknowledgements"],
} as const;
