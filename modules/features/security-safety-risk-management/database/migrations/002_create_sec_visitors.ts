export const migration = {
  id: "002_create_sec_visitors",
  name: "Create sec_visitors",
  up: [
    `CREATE TABLE sec_visitors (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      host_id uuid,
      visit_at timestamptz,
      status text NOT NULL DEFAULT 'expected'
        CHECK (status IN ('expected', 'checked_in', 'checked_out')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sec_visitors_club_idx ON sec_visitors (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS sec_visitors"],
} as const;
