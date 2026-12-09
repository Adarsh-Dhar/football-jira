export const migration = {
  id: "011_create_ethics_audits",
  name: "Create ethics_audits",
  up: [
    `CREATE TABLE ethics_audits (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      scope text,
      due_on date,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'complete')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ethics_audits_club_idx ON ethics_audits (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ethics_audits"],
} as const;
