export const migration = {
  id: "013_create_hr_documents",
  name: "Create hr_documents",
  up: [
    `CREATE TABLE hr_documents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      doc_type text NOT NULL,
      file_ref text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_documents_club_idx ON hr_documents (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS hr_documents"],
} as const;
