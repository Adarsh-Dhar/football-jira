export const migration = {
  id: "001_create_dep_event_types",
  name: "Create dep_event_types",
  up: [
    `CREATE TABLE dep_event_types (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      event_key text,
      source_module text,
      status text NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'retired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX dep_event_types_club_idx ON dep_event_types (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS dep_event_types"],
} as const;
