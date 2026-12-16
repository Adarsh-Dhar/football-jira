// External notification delivery: per-user channel contacts
// (email address / push token) and a delivery queue with retry
// state for non-in-app channels.
export const migration = {
  id: "021_shared_notification_delivery",
  name: "Shared notification delivery queue and contacts",
  up: [
    `CREATE TABLE IF NOT EXISTS shared_notification_contacts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      user_id uuid NOT NULL,
      channel text NOT NULL CHECK (channel IN ('email', 'push')),
      address text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (club_id, user_id, channel)
    )`,
    `CREATE INDEX IF NOT EXISTS shared_notification_contacts_lookup_idx
       ON shared_notification_contacts (club_id, user_id, channel)`,
    `CREATE TABLE IF NOT EXISTS shared_notification_deliveries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      notification_id uuid NOT NULL
        REFERENCES shared_notifications (id) ON DELETE CASCADE,
      channel text NOT NULL CHECK (channel IN ('email', 'push')),
      destination text,
      status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'sent', 'failed', 'skipped', 'dead')),
      attempts integer NOT NULL DEFAULT 0,
      max_attempts integer NOT NULL DEFAULT 5,
      next_retry_at timestamptz NOT NULL DEFAULT now(),
      last_error text,
      provider_ref text,
      sent_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (notification_id, channel)
    )`,
    `CREATE INDEX IF NOT EXISTS shared_notification_deliveries_pending_idx
       ON shared_notification_deliveries (club_id, status, next_retry_at)`,
  ],
  down: [
    "DROP TABLE IF EXISTS shared_notification_deliveries",
    "DROP TABLE IF EXISTS shared_notification_contacts",
  ],
} as const;
