export const migration = {
  id: "007_create_impact_workflow_runs",
  name: "Create impact_workflow_runs",
  up: [
    `CREATE TABLE impact_workflow_runs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      template_id uuid NOT NULL,
      subject_ref text,
      started_at timestamptz,
      status text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX impact_workflow_runs_club_idx ON impact_workflow_runs (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS impact_workflow_runs"],
} as const;
