export const migration = {
  id: "007_create_kit_repairs",
  name: "Create kit_repairs",
  up: [
    `CREATE TABLE kit_repairs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      item_id uuid NOT NULL,
      issue text NOT NULL,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'done')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX kit_repairs_club_idx ON kit_repairs (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS kit_repairs"],
} as const;
