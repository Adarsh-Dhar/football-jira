export const migration = {
  id: "006_create_ctr_transfer_windows",
  name: "Create ctr_transfer_windows",
  up: [
    `CREATE TABLE ctr_transfer_windows (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      opens_on date,
      closes_on date,
      status text NOT NULL DEFAULT 'upcoming'
        CHECK (status IN ('upcoming', 'open', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ctr_transfer_windows_club_idx ON ctr_transfer_windows (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ctr_transfer_windows"],
} as const;
