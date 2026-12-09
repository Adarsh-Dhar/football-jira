export const migration = {
  id: "008_create_ethics_integrity_reports",
  name: "Create ethics_integrity_reports",
  up: [
    `CREATE TABLE ethics_integrity_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      integrity_type text NOT NULL,
      summary text,
      reported_on date,
      status text NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'reviewing', 'escalated', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ethics_integrity_reports_club_idx ON ethics_integrity_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ethics_integrity_reports"],
} as const;
