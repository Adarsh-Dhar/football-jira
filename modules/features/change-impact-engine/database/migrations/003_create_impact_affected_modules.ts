export const migration = {
  id: "003_create_impact_affected_modules",
  name: "Create impact_affected_modules",
  up: [
    `CREATE TABLE impact_affected_modules (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      assessment_id uuid NOT NULL,
      module_key text NOT NULL,
      impact_description text,
      required_action text,
      status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'acknowledged', 'resolved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX impact_affected_modules_club_idx ON impact_affected_modules (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS impact_affected_modules"],
} as const;
