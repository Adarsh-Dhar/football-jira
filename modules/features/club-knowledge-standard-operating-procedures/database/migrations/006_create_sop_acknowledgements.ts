export const migration = {
  id: "006_create_sop_acknowledgements",
  name: "Create sop_acknowledgements",
  up: [
    `CREATE TABLE sop_acknowledgements (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      document_id uuid NOT NULL,
      person_id uuid NOT NULL,
      acknowledged_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sop_acknowledgements_club_idx ON sop_acknowledgements (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS sop_acknowledgements"],
} as const;
