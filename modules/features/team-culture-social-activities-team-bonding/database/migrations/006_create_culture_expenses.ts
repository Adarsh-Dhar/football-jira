export const migration = {
  id: "006_create_culture_expenses",
  name: "Create culture_expenses",
  up: [
    `CREATE TABLE culture_expenses (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      event_id uuid NOT NULL,
      description text NOT NULL,
      amount numeric(14,2) NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX culture_expenses_club_idx ON culture_expenses (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS culture_expenses"],
} as const;
