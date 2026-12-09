export const migration = {
  id: "002_create_mday_checklist_items",
  name: "Create mday_checklist_items",
  up: [
    `CREATE TABLE mday_checklist_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      plan_id uuid,
      department_id uuid,
      owner_id uuid,
      due_at timestamptz,
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'done', 'blocked')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX mday_checklist_items_club_idx ON mday_checklist_items (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS mday_checklist_items"],
} as const;
