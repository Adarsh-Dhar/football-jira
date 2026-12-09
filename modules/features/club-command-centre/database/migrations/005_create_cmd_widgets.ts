export const migration = {
  id: "005_create_cmd_widgets",
  name: "Create cmd_widgets",
  up: [
    `CREATE TABLE cmd_widgets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      widget_type text NOT NULL,
      config jsonb,
      owner_id uuid,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cmd_widgets_club_idx ON cmd_widgets (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cmd_widgets"],
} as const;
