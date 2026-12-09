export const migration = {
  id: "003_create_sec_security_plans",
  name: "Create sec_security_plans",
  up: [
    `CREATE TABLE sec_security_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      fixture_id uuid,
      plan_type text,
      document_key text,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sec_security_plans_club_idx ON sec_security_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS sec_security_plans"],
} as const;
