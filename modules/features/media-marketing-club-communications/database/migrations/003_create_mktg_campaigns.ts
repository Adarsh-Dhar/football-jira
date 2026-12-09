export const migration = {
  id: "003_create_mktg_campaigns",
  name: "Create mktg_campaigns",
  up: [
    `CREATE TABLE mktg_campaigns (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      sponsor_id uuid,
      starts_on date,
      ends_on date,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved', 'active', 'ended')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX mktg_campaigns_club_idx ON mktg_campaigns (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS mktg_campaigns"],
} as const;
