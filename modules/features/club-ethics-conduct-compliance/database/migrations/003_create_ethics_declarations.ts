export const migration = {
  id: "003_create_ethics_declarations",
  name: "Create ethics_declarations",
  up: [
    `CREATE TABLE ethics_declarations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      declarant_id uuid NOT NULL,
      declaration_type text NOT NULL,
      description text,
      status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'cleared', 'escalated')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ethics_declarations_club_idx ON ethics_declarations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ethics_declarations"],
} as const;
