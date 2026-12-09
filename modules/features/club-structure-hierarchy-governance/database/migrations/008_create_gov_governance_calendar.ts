export const migration = {
  id: "008_create_gov_governance_calendar",
  name: "Create gov_governance_calendar",
  up: [
    `CREATE TABLE gov_governance_calendar (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      due_on date NOT NULL,
      owner_id uuid,
      status text NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'done', 'overdue')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX gov_governance_calendar_club_idx ON gov_governance_calendar (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS gov_governance_calendar"],
} as const;
