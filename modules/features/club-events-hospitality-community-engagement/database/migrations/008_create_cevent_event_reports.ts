export const migration = {
  id: "008_create_cevent_event_reports",
  name: "Create cevent_event_reports",
  up: [
    `CREATE TABLE cevent_event_reports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      event_id uuid NOT NULL,
      title text NOT NULL,
      summary text,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'final')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cevent_event_reports_club_idx ON cevent_event_reports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cevent_event_reports"],
} as const;
