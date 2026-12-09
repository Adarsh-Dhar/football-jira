export const migration = {
  id: "008_create_ppr_statements",
  name: "Create ppr_statements",
  up: [
    `CREATE TABLE ppr_statements (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      incident_id uuid,
      title text NOT NULL,
      body_ref text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'legal_review', 'approved', 'issued')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ppr_statements_club_idx ON ppr_statements (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ppr_statements"],
} as const;
