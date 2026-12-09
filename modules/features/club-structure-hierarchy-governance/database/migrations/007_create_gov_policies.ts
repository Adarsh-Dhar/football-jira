export const migration = {
  id: "007_create_gov_policies",
  name: "Create gov_policies",
  up: [
    `CREATE TABLE gov_policies (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      version text,
      owner_id uuid,
      review_on date,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX gov_policies_club_idx ON gov_policies (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS gov_policies"],
} as const;
