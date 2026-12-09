export const migration = {
  id: "002_create_sop_document_versions",
  name: "Create sop_document_versions",
  up: [
    `CREATE TABLE sop_document_versions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      document_id uuid NOT NULL,
      version_label text NOT NULL,
      content_ref text,
      change_note text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sop_document_versions_club_idx ON sop_document_versions (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS sop_document_versions"],
} as const;
