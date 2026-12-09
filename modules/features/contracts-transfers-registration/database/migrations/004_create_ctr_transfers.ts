export const migration = {
  id: "004_create_ctr_transfers",
  name: "Create ctr_transfers",
  up: [
    `CREATE TABLE ctr_transfers (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      player_id uuid,
      other_club text,
      direction text,
      window_id uuid,
      status text NOT NULL DEFAULT 'negotiating'
        CHECK (status IN ('negotiating', 'approved', 'completed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ctr_transfers_club_idx ON ctr_transfers (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ctr_transfers"],
} as const;
