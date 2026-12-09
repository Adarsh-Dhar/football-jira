export const migration = {
  id: "008_create_rel_agent_communications",
  name: "Create rel_agent_communications",
  up: [
    `CREATE TABLE rel_agent_communications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      agent_ref text,
      summary text,
      occurred_on date,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_agent_communications_club_idx ON rel_agent_communications (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS rel_agent_communications"],
} as const;
