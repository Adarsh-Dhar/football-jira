export const migration = {
  id: "002_create_ctr_renewals",
  name: "Create ctr_renewals",
  up: [
    `CREATE TABLE ctr_renewals (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      contract_id uuid,
      due_on date,
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'agreed', 'declined')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ctr_renewals_club_idx ON ctr_renewals (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ctr_renewals"],
} as const;
