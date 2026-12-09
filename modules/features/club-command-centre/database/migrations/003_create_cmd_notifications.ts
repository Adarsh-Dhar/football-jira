export const migration = {
  id: "003_create_cmd_notifications",
  name: "Create cmd_notifications",
  up: [
    `CREATE TABLE cmd_notifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      body text,
      recipient_id uuid,
      severity text,
      status text NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'dismissed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cmd_notifications_club_idx ON cmd_notifications (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cmd_notifications"],
} as const;
