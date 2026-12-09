export const migration = {
  id: "010_create_culture_traditions",
  name: "Create culture_traditions",
  up: [
    `CREATE TABLE culture_traditions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      description text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX culture_traditions_club_idx ON culture_traditions (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS culture_traditions"],
} as const;
