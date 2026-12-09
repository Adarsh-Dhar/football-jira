export const migration = {
  id: "029_create_integration_sync_records",
  name: "Create integration_sync_records",
  up: [
    `CREATE TABLE integration_sync_records (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      provider text NOT NULL,
      entity_type text NOT NULL,
      entity_id uuid NOT NULL,
      direction text NOT NULL,
      status text NOT NULL DEFAULT 'pending',
      external_id text,
      payload_hash text,
      attempts integer NOT NULL DEFAULT 0,
      last_error text,
      synced_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT integration_sync_direction_check
        CHECK (direction IN ('inbound', 'outbound')),
      CONSTRAINT integration_sync_status_check
        CHECK (status IN (
          'pending', 'synced', 'failed', 'conflict', 'skipped'
        ))
    )`,
    `CREATE UNIQUE INDEX integration_sync_unique
      ON integration_sync_records
      (provider, entity_type, entity_id, direction)`,
    `CREATE INDEX integration_sync_status_idx
      ON integration_sync_records (status, updated_at)
      WHERE status IN ('pending', 'failed')`,
    `CREATE INDEX integration_sync_club_idx
      ON integration_sync_records (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS integration_sync_records",
  ],
} as const;
