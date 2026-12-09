export const migration = {
  id: "002_create_autom_workflow_runs",
  name: "Create autom_workflow_runs",
  up: [
    `CREATE TABLE autom_workflow_runs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      rule_id uuid,
      subject_id uuid,
      started_at timestamptz,
      finished_at timestamptz,
      status text NOT NULL DEFAULT 'queued'
        CHECK (status IN ('queued', 'running', 'awaiting_approval', 'completed', 'failed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX autom_workflow_runs_club_idx ON autom_workflow_runs (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS autom_workflow_runs"],
} as const;
