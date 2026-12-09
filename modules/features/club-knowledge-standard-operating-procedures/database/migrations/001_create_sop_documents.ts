export const migration = {
  id: "001_create_sop_documents",
  name: "Create sop_documents",
  up: [
    `CREATE TABLE sop_documents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      doc_type text NOT NULL,
      owner_id uuid,
      summary text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'published', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sop_documents_club_idx ON sop_documents (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS sop_documents"],
} as const;
