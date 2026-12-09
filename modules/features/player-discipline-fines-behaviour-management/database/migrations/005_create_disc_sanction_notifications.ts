export const migration = {
  id: "005_create_disc_sanction_notifications",
  name: "Create disc_sanction_notifications",
  up: [
    `CREATE TABLE disc_sanction_notifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      sanction_id uuid NOT NULL,
      sent_at timestamptz,
      channel text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX disc_sanction_notifications_club_idx ON disc_sanction_notifications (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS disc_sanction_notifications"],
} as const;
