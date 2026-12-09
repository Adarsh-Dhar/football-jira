export const migration = {
  id: "024_create_documents",
  name: "Create documents",
  up: [
    `CREATE TABLE documents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      owner_type text NOT NULL,
      owner_id uuid NOT NULL,
      document_type text NOT NULL,
      file_name text NOT NULL,
      mime_type text NOT NULL,
      size_bytes bigint NOT NULL,
      storage_key text NOT NULL,
      status text NOT NULL DEFAULT 'uploaded',
      verified_by uuid,
      verified_at timestamptz,
      expires_at timestamptz,
      uploaded_by uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT documents_status_check
        CHECK (status IN (
          'uploaded', 'processing', 'verified',
          'rejected', 'expired', 'deleted'
        )),
      CONSTRAINT documents_owner_type_check
        CHECK (owner_type IN (
          'player', 'guardian', 'coach', 'team',
          'contract', 'registration', 'case'
        ))
    )`,
    `CREATE INDEX documents_owner_idx
      ON documents (owner_type, owner_id)`,
    `CREATE INDEX documents_club_type_idx
      ON documents (club_id, document_type, status)`,
    `CREATE INDEX documents_expiry_idx
      ON documents (expires_at) WHERE expires_at IS NOT NULL`,
  ],
  down: [
    "DROP TABLE IF EXISTS documents",
  ],
} as const;
