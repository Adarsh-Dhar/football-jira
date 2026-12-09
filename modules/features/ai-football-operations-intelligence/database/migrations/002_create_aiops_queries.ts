export const migration = {
  id: "002_create_aiops_queries",
  name: "Create aiops_queries",
  up: [
    `CREATE TABLE aiops_queries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      user_id uuid,
      agent_id uuid,
      question text,
      answer text,
      status text NOT NULL DEFAULT 'received'
        CHECK (status IN ('received', 'answered', 'refused')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX aiops_queries_club_idx ON aiops_queries (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS aiops_queries"],
} as const;
