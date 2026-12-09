export const migration = {
  id: "004_create_impact_action_plans",
  name: "Create impact_action_plans",
  up: [
    `CREATE TABLE impact_action_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      assessment_id uuid NOT NULL,
      title text NOT NULL,
      owner_id uuid,
      due_on date,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'done', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX impact_action_plans_club_idx ON impact_action_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS impact_action_plans"],
} as const;
