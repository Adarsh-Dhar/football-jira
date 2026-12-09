export const migration = {
  id: "003_create_kit_issues",
  name: "Create kit_issues",
  up: [
    `CREATE TABLE kit_issues (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      item_id uuid NOT NULL,
      issued_to_id uuid NOT NULL,
      issued_on date,
      status text NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'returned', 'lost')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX kit_issues_club_idx ON kit_issues (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS kit_issues"],
} as const;
