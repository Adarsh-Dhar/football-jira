export const migration = {
  id: "003_create_tact_set_pieces",
  name: "Create tact_set_pieces",
  up: [
    `CREATE TABLE tact_set_pieces (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      set_piece_type text,
      diagram_ref text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX tact_set_pieces_club_idx ON tact_set_pieces (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS tact_set_pieces"],
} as const;
