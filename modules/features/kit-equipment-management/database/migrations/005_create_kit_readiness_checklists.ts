export const migration = {
  id: "005_create_kit_readiness_checklists",
  name: "Create kit_readiness_checklists",
  up: [
    `CREATE TABLE kit_readiness_checklists (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid,
      title text NOT NULL,
      items jsonb,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'complete')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX kit_readiness_checklists_club_idx ON kit_readiness_checklists (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS kit_readiness_checklists"],
} as const;
