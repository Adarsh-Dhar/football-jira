export const migration = {
  id: "009_create_rel_contract_discussions",
  name: "Create rel_contract_discussions",
  up: [
    `CREATE TABLE rel_contract_discussions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      scheduled_at timestamptz,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'held', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_contract_discussions_club_idx ON rel_contract_discussions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS rel_contract_discussions"],
} as const;
