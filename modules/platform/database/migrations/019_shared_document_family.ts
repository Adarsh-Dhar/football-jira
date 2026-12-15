// Shared documents: family root for version chains.
//
// Every version row already links to its immediate parent via
// parent_document_id (migration 016). Version history and the
// "latest only" register view need the family root instead, so
// this adds root_document_id: v1 rows point at themselves, later
// versions inherit the parent's root. Existing rows are backfilled
// (parents first, then children) so pre-migration chains resolve.

export const migration = {
  id: "019_shared_document_family",
  name: "Shared document version family root",
  up: [
    `ALTER TABLE shared_documents
       ADD COLUMN IF NOT EXISTS root_document_id uuid`,
    `WITH RECURSIVE chain AS (
       SELECT id, id AS root FROM shared_documents
         WHERE parent_document_id IS NULL
       UNION ALL
       SELECT d.id, c.root FROM shared_documents d
         JOIN chain c ON d.parent_document_id = c.id
     )
     UPDATE shared_documents d SET root_document_id = c.root
       FROM chain c
       WHERE d.id = c.id AND d.root_document_id IS NULL`,
    `UPDATE shared_documents SET root_document_id = id
       WHERE root_document_id IS NULL`,
    `CREATE INDEX IF NOT EXISTS shared_documents_family_idx
       ON shared_documents (club_id, root_document_id)`,
  ],
  down: [
    `DROP INDEX IF EXISTS shared_documents_family_idx`,
    `ALTER TABLE shared_documents
       DROP COLUMN IF EXISTS root_document_id`,
  ],
} as const;
