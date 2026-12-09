export const migration = {
  id: "002_create_hr_contracts",
  name: "Create hr_contracts",
  up: [
    `CREATE TABLE hr_contracts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      staff_id uuid NOT NULL,
      contract_type text,
      starts_on date,
      ends_on date,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'ended')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX hr_contracts_club_idx ON hr_contracts (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS hr_contracts"],
} as const;
