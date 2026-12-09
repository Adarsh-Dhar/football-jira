export const migration = {
  id: "001_create_autom_automation_rules",
  name: "Create autom_automation_rules",
  up: [
    `CREATE TABLE autom_automation_rules (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      trigger_event text,
      definition text,
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved', 'enabled', 'disabled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX autom_automation_rules_club_idx ON autom_automation_rules (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS autom_automation_rules"],
} as const;
