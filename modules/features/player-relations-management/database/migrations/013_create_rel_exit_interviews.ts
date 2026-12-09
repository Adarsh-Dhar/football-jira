export const migration = {
  id: "013_create_rel_exit_interviews",
  name: "Create rel_exit_interviews",
  up: [
    `CREATE TABLE rel_exit_interviews (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      conducted_on date,
      summary_ref text,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'held')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_exit_interviews_club_idx ON rel_exit_interviews (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS rel_exit_interviews"],
} as const;
