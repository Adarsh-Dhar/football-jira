export const migration = {
  id: "005_create_ethics_whistleblowing_reports",
  name: "Create ethics_whistleblowing_reports",
  up: [
    `CREATE TABLE ethics_whistleblowing_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      category text NOT NULL,
      summary text,
      received_at timestamptz,
      status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'triaged', 'investigating', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ethics_whistleblowing_reports_club_idx ON ethics_whistleblowing_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ethics_whistleblowing_reports"],
} as const;
