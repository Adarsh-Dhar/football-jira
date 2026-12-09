export const migration = {
  id: "004_create_dep_occurrences",
  name: "Create dep_occurrences",
  up: [
    `CREATE TABLE dep_occurrences (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      event_type_id uuid,
      subject_id uuid,
      occurred_at timestamptz,
      status text NOT NULL DEFAULT 'received'
        CHECK (status IN ('received', 'dispatched', 'failed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX dep_occurrences_club_idx ON dep_occurrences (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS dep_occurrences"],
} as const;
