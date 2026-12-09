export const migration = {
  id: "002_create_recruit_targets",
  name: "Create recruit_targets",
  up: [
    `CREATE TABLE recruit_targets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      position text,
      current_club text,
      provider_ref text,
      status text NOT NULL DEFAULT 'discovered'
        CHECK (status IN ('discovered', 'monitoring', 'shortlisted', 'rejected', 'signed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX recruit_targets_club_idx ON recruit_targets (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS recruit_targets"],
} as const;
