export const migration = {
  id: "003_create_aiops_suggestions",
  name: "Create aiops_suggestions",
  up: [
    `CREATE TABLE aiops_suggestions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      agent_id uuid,
      rationale text,
      decided_by_id uuid,
      decided_at timestamptz,
      status text NOT NULL DEFAULT 'proposed'
        CHECK (status IN ('proposed', 'accepted', 'rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX aiops_suggestions_club_idx ON aiops_suggestions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS aiops_suggestions"],
} as const;
