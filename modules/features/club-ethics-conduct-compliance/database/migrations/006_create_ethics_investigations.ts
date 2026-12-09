export const migration = {
  id: "006_create_ethics_investigations",
  name: "Create ethics_investigations",
  up: [
    `CREATE TABLE ethics_investigations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      case_ref text NOT NULL,
      lead_id uuid,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ethics_investigations_club_idx ON ethics_investigations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ethics_investigations"],
} as const;
