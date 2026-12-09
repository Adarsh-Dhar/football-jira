export const migration = {
  id: "004_create_comp_match_documents",
  name: "Create comp_match_documents",
  up: [
    `CREATE TABLE comp_match_documents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid,
      doc_type text NOT NULL,
      file_ref text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comp_match_documents_club_idx ON comp_match_documents (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comp_match_documents"],
} as const;
