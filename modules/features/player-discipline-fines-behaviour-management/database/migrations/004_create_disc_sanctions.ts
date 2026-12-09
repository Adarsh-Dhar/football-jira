export const migration = {
  id: "004_create_disc_sanctions",
  name: "Create disc_sanctions",
  up: [
    `CREATE TABLE disc_sanctions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      incident_id uuid NOT NULL,
      sanction_type text NOT NULL,
      proposed_amount numeric(14,2),
      currency text,
      status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'approved', 'notified', 'paid', 'disputed', 'waived')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX disc_sanctions_club_idx ON disc_sanctions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS disc_sanctions"],
} as const;
