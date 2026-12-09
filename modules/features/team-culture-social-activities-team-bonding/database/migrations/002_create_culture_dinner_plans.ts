export const migration = {
  id: "002_create_culture_dinner_plans",
  name: "Create culture_dinner_plans",
  up: [
    `CREATE TABLE culture_dinner_plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      event_id uuid NOT NULL,
      restaurant text NOT NULL,
      reservation_ref text,
      seating jsonb,
      menu jsonb,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'booked', 'done')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX culture_dinner_plans_club_idx ON culture_dinner_plans (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS culture_dinner_plans"],
} as const;
