export const migration = {
  id: "007_create_tact_video_sessions",
  name: "Create tact_video_sessions",
  up: [
    `CREATE TABLE tact_video_sessions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      scheduled_at timestamptz,
      audience text,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'held')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX tact_video_sessions_club_idx ON tact_video_sessions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS tact_video_sessions"],
} as const;
