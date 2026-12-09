export const migration = {
  id: "007_create_ctr_agents",
  name: "Create ctr_agents",
  up: [
    `CREATE TABLE ctr_agents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      agency text,
      contact text,
      status text NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ctr_agents_club_idx ON ctr_agents (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ctr_agents"],
} as const;
