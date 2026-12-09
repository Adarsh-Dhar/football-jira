export const migration = {
  id: "005_create_ppr_media_training",
  name: "Create ppr_media_training",
  up: [
    `CREATE TABLE ppr_media_training (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid,
      session_on date NOT NULL,
      trainer text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ppr_media_training_club_idx ON ppr_media_training (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS ppr_media_training"],
} as const;
