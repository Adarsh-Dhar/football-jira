export const migration = {
  id: "002_create_impact_impact_assessments",
  name: "Create impact_impact_assessments",
  up: [
    `CREATE TABLE impact_impact_assessments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      change_event_id uuid NOT NULL,
      summary text,
      severity text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'complete')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX impact_impact_assessments_club_idx ON impact_impact_assessments (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS impact_impact_assessments"],
} as const;
