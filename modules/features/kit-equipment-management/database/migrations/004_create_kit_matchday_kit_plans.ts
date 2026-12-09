export const migration = {
  id: "004_create_kit_matchday_kit_plans",
  name: "Create kit_matchday_kit_plans",
  up: [
    `CREATE TABLE kit_matchday_kit_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      kit_type text NOT NULL,
      notes text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'confirmed', 'packed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX kit_matchday_kit_plans_club_idx ON kit_matchday_kit_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS kit_matchday_kit_plans"],
} as const;
