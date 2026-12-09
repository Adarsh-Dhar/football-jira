export const migration = {
  id: "007_create_sec_risks",
  name: "Create sec_risks",
  up: [
    `CREATE TABLE sec_risks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      owner_id uuid,
      likelihood text,
      impact text,
      mitigation text,
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'mitigated', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sec_risks_club_idx ON sec_risks (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS sec_risks"],
} as const;
