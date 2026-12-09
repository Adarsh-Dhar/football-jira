export const migration = {
  id: "021_create_pathways",
  name: "Create pathways",
  up: [
    `CREATE TABLE pathways (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      description text,
      stages jsonb NOT NULL DEFAULT '[]'::jsonb,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT pathways_unique
        UNIQUE (club_id, name)
    )`,
    `CREATE INDEX pathways_club_idx
      ON pathways (club_id, active)`,
  ],
  down: [
    "DROP TABLE IF EXISTS pathways",
  ],
} as const;
