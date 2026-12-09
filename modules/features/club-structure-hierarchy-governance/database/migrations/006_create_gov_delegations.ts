export const migration = {
  id: "006_create_gov_delegations",
  name: "Create gov_delegations",
  up: [
    `CREATE TABLE gov_delegations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      delegator_id uuid NOT NULL,
      delegate_id uuid NOT NULL,
      scope text NOT NULL,
      starts_on date,
      ends_on date,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX gov_delegations_club_idx ON gov_delegations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS gov_delegations"],
} as const;
