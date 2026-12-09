export const migration = {
  id: "005_create_comms_shared_documents",
  name: "Create comms_shared_documents",
  up: [
    `CREATE TABLE comms_shared_documents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      storage_key text,
      audience text,
      status text NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'archived')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comms_shared_documents_club_idx ON comms_shared_documents (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comms_shared_documents"],
} as const;
