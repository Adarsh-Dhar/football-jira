export const migration = {
  id: "004_create_ethics_gifts_hospitality",
  name: "Create ethics_gifts_hospitality",
  up: [
    `CREATE TABLE ethics_gifts_hospitality (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      giver text NOT NULL,
      recipient_id uuid NOT NULL,
      value_estimate numeric(14,2),
      description text,
      status text NOT NULL DEFAULT 'disclosed' CHECK (status IN ('disclosed', 'approved', 'rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ethics_gifts_hospitality_club_idx ON ethics_gifts_hospitality (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ethics_gifts_hospitality"],
} as const;
