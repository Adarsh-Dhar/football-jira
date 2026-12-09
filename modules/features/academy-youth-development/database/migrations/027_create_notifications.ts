export const migration = {
  id: "027_create_notifications",
  name: "Create notifications",
  up: [
    `CREATE TABLE notifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      recipient_type text NOT NULL,
      recipient_id uuid NOT NULL,
      channel text NOT NULL,
      template text,
      subject text,
      body text,
      status text NOT NULL DEFAULT 'queued',
      scheduled_at timestamptz,
      sent_at timestamptz,
      provider_message_id text,
      error text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT notifications_channel_check
        CHECK (channel IN ('email', 'sms', 'whatsapp', 'push')),
      CONSTRAINT notifications_status_check
        CHECK (status IN (
          'queued', 'sent', 'delivered', 'failed', 'cancelled'
        ))
    )`,
    `CREATE INDEX notifications_recipient_idx
      ON notifications (recipient_type, recipient_id, created_at DESC)`,
    `CREATE INDEX notifications_status_idx
      ON notifications (status, scheduled_at)
      WHERE status = 'queued'`,
    `CREATE INDEX notifications_club_idx
      ON notifications (club_id)`,
  ],
  down: [
    "DROP TABLE IF EXISTS notifications",
  ],
} as const;
