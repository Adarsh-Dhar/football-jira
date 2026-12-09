export const migration = {
  id: "008_create_ctr_obligations",
  name: "Create ctr_obligations",
  up: [
    `CREATE TABLE ctr_obligations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      contract_id uuid,
      obligation_type text,
      due_on date,
      status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'met', 'lapsed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ctr_obligations_club_idx ON ctr_obligations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ctr_obligations"],
} as const;
