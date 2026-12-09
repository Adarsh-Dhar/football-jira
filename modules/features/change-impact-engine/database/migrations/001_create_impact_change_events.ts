export const migration = {
  id: "001_create_impact_change_events",
  name: "Create impact_change_events",
  up: [
    `CREATE TABLE impact_change_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      source_module text NOT NULL,
      source_ref text,
      change_type text NOT NULL,
      occurred_at timestamptz,
      status text NOT NULL DEFAULT 'detected' CHECK (status IN ('detected', 'analysed', 'actioned', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX impact_change_events_club_idx ON impact_change_events (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS impact_change_events"],
} as const;
