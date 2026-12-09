export const migration = {
  id: "001_create_disc_policies",
  name: "Create disc_policies",
  up: [
    `CREATE TABLE disc_policies (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      version text NOT NULL,
      effective_from date,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX disc_policies_club_idx ON disc_policies (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS disc_policies"],
} as const;
