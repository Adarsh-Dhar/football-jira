export const migration = {
  id: "005_create_sop_templates",
  name: "Create sop_templates",
  up: [
    `CREATE TABLE sop_templates (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      template_type text NOT NULL,
      content_ref text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX sop_templates_club_idx ON sop_templates (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS sop_templates"],
} as const;
