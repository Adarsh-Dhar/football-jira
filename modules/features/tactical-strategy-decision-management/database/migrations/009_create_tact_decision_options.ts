export const migration = {
  id: "009_create_tact_decision_options",
  name: "Create tact_decision_options",
  up: [
    `CREATE TABLE tact_decision_options (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      decision_id uuid NOT NULL,
      option text NOT NULL,
      rationale text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX tact_decision_options_club_idx ON tact_decision_options (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS tact_decision_options"],
} as const;
