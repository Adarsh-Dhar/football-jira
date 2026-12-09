export const migration = {
  id: "009_create_ppr_sponsor_obligations",
  name: "Create ppr_sponsor_obligations",
  up: [
    `CREATE TABLE ppr_sponsor_obligations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      sponsor text NOT NULL,
      obligation_type text,
      due_on date,
      status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'missed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ppr_sponsor_obligations_club_idx ON ppr_sponsor_obligations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ppr_sponsor_obligations"],
} as const;
