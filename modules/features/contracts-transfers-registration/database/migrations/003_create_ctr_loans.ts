export const migration = {
  id: "003_create_ctr_loans",
  name: "Create ctr_loans",
  up: [
    `CREATE TABLE ctr_loans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      player_id uuid,
      other_club text,
      starts_on date,
      ends_on date,
      status text NOT NULL DEFAULT 'proposed'
        CHECK (status IN ('proposed', 'active', 'ended')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ctr_loans_club_idx ON ctr_loans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ctr_loans"],
} as const;
