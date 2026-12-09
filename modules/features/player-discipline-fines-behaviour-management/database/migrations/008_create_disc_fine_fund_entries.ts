export const migration = {
  id: "008_create_disc_fine_fund_entries",
  name: "Create disc_fine_fund_entries",
  up: [
    `CREATE TABLE disc_fine_fund_entries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      entry_type text NOT NULL,
      amount numeric(14,2) NOT NULL,
      purpose text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX disc_fine_fund_entries_club_idx ON disc_fine_fund_entries (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS disc_fine_fund_entries"],
} as const;
