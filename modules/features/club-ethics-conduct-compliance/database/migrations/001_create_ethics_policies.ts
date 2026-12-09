export const migration = {
  id: "001_create_ethics_policies",
  name: "Create ethics_policies",
  up: [
    `CREATE TABLE ethics_policies (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      policy_type text NOT NULL,
      version text NOT NULL,
      effective_from date,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ethics_policies_club_idx ON ethics_policies (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ethics_policies"],
} as const;
