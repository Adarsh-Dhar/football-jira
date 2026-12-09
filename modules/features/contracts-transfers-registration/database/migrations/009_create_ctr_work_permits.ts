export const migration = {
  id: "009_create_ctr_work_permits",
  name: "Create ctr_work_permits",
  up: [
    `CREATE TABLE ctr_work_permits (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      player_id uuid,
      permit_type text,
      expires_on date,
      status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'granted', 'refused', 'expired')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ctr_work_permits_club_idx ON ctr_work_permits (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS ctr_work_permits"],
} as const;
