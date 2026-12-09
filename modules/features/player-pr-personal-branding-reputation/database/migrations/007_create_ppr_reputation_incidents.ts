export const migration = {
  id: "007_create_ppr_reputation_incidents",
  name: "Create ppr_reputation_incidents",
  up: [
    `CREATE TABLE ppr_reputation_incidents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      severity text,
      reported_at timestamptz,
      status text NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'assessing', 'responding', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ppr_reputation_incidents_club_idx ON ppr_reputation_incidents (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ppr_reputation_incidents"],
} as const;
