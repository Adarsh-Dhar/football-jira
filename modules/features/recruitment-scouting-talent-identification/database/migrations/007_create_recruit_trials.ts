export const migration = {
  id: "007_create_recruit_trials",
  name: "Create recruit_trials",
  up: [
    `CREATE TABLE recruit_trials (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      target_id uuid,
      starts_on date,
      ends_on date,
      status text NOT NULL DEFAULT 'planned'
        CHECK (status IN ('planned', 'active', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX recruit_trials_club_idx ON recruit_trials (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS recruit_trials"],
} as const;
