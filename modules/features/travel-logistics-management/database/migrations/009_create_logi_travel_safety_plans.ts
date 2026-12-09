export const migration = {
  id: "009_create_logi_travel_safety_plans",
  name: "Create logi_travel_safety_plans",
  up: [
    `CREATE TABLE logi_travel_safety_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      trip_id uuid NOT NULL,
      plan_ref text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX logi_travel_safety_plans_club_idx ON logi_travel_safety_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS logi_travel_safety_plans"],
} as const;
