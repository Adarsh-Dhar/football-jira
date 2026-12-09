export const migration = {
  id: "006_create_impact_workflow_templates",
  name: "Create impact_workflow_templates",
  up: [
    `CREATE TABLE impact_workflow_templates (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      trigger_event text,
      steps jsonb,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX impact_workflow_templates_club_idx ON impact_workflow_templates (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS impact_workflow_templates"],
} as const;
