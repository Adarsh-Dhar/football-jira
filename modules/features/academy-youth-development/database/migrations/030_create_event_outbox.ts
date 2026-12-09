export const migration = {
  id: "030_create_event_outbox",
  name: "Create event_outbox and idempotency_records",
  up: [
    `CREATE TABLE event_outbox (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid,
      event_name text NOT NULL,
      aggregate_type text NOT NULL,
      aggregate_id text NOT NULL,
      payload jsonb NOT NULL,
      status text NOT NULL DEFAULT 'pending',
      attempts integer NOT NULL DEFAULT 0,
      next_attempt_at timestamptz NOT NULL DEFAULT now(),
      published_at timestamptz,
      last_error text,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT event_outbox_status_check
        CHECK (status IN ('pending', 'published', 'failed'))
    )`,
    `CREATE INDEX event_outbox_pending_idx
      ON event_outbox (next_attempt_at)
      WHERE status = 'pending'`,
    `CREATE INDEX event_outbox_aggregate_idx
      ON event_outbox (aggregate_type, aggregate_id)`,

    `CREATE TABLE idempotency_records (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid,
      idempotency_key text NOT NULL,
      actor_id uuid,
      request_hash text NOT NULL,
      response_status integer,
      response_body jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      expires_at timestamptz NOT NULL,
      CONSTRAINT idempotency_records_unique
        UNIQUE (club_id, idempotency_key)
    )`,
    `CREATE INDEX idempotency_records_expiry_idx
      ON idempotency_records (expires_at)`,

    `CREATE TABLE academy_reference_data (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid,
      domain text NOT NULL,
      key text NOT NULL,
      label text NOT NULL,
      sort_order integer NOT NULL DEFAULT 0,
      attributes jsonb NOT NULL DEFAULT '{}'::jsonb,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE UNIQUE INDEX academy_reference_data_unique
      ON academy_reference_data (domain, key)
      WHERE club_id IS NULL`,
    `CREATE UNIQUE INDEX academy_reference_data_club_unique
      ON academy_reference_data (club_id, domain, key)
      WHERE club_id IS NOT NULL`,
    `CREATE INDEX academy_reference_data_domain_idx
      ON academy_reference_data (domain, active, sort_order)`,
  ],
  down: [
    "DROP TABLE IF EXISTS academy_reference_data",
    "DROP TABLE IF EXISTS idempotency_records",
    "DROP TABLE IF EXISTS event_outbox",
  ],
} as const;
