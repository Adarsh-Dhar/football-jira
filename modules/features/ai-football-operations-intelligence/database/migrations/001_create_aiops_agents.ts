export const migration = {
  id: "001_create_aiops_agents",
  name: "Create aiops_agents",
  up: [
    `CREATE TABLE aiops_agents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      agent_type text,
      purpose text,
      status text NOT NULL DEFAULT 'disabled'
        CHECK (status IN ('disabled', 'enabled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX aiops_agents_club_idx ON aiops_agents (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS aiops_agents"],
} as const;
