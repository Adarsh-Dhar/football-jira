export const migration = {
  id: "007_create_ethics_safeguarding_cases",
  name: "Create ethics_safeguarding_cases",
  up: [
    `CREATE TABLE ethics_safeguarding_cases (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      case_ref text NOT NULL,
      summary text,
      reported_on date,
      status text NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'triaged', 'open', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ethics_safeguarding_cases_club_idx ON ethics_safeguarding_cases (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ethics_safeguarding_cases"],
} as const;
