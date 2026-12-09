export const migration = {
  id: "005_create_ctr_registrations",
  name: "Create ctr_registrations",
  up: [
    `CREATE TABLE ctr_registrations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      player_id uuid,
      competition text,
      due_on date,
      status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'submitted', 'registered', 'rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ctr_registrations_club_idx ON ctr_registrations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ctr_registrations"],
} as const;
