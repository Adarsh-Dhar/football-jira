export const migration = {
  id: "008_create_medp_supplies",
  name: "Create medp_supplies",
  up: [
    `CREATE TABLE medp_supplies (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      item text NOT NULL,
      quantity integer,
      reorder_level integer,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX medp_supplies_club_idx ON medp_supplies (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS medp_supplies"],
} as const;
