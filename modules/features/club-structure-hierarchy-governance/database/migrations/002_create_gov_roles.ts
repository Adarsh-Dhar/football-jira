export const migration = {
  id: "002_create_gov_roles",
  name: "Create gov_roles",
  up: [
    `CREATE TABLE gov_roles (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      unit_id uuid,
      responsibilities text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX gov_roles_club_idx ON gov_roles (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS gov_roles"],
} as const;
