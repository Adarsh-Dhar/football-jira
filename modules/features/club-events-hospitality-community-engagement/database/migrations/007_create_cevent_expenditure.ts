export const migration = {
  id: "007_create_cevent_expenditure",
  name: "Create cevent_expenditure",
  up: [
    `CREATE TABLE cevent_expenditure (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      event_id uuid NOT NULL,
      description text NOT NULL,
      amount numeric(14,2) NOT NULL,
      currency text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cevent_expenditure_club_idx ON cevent_expenditure (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS cevent_expenditure"],
} as const;
