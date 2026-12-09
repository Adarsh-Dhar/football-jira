export const migration = {
  id: "008_create_recruit_due_diligence",
  name: "Create recruit_due_diligence",
  up: [
    `CREATE TABLE recruit_due_diligence (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      target_id uuid,
      findings text,
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'cleared', 'flagged')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX recruit_due_diligence_club_idx ON recruit_due_diligence (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS recruit_due_diligence"],
} as const;
