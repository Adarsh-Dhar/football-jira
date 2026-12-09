export const migration = {
  id: "004_create_rel_grievances",
  name: "Create rel_grievances",
  up: [
    `CREATE TABLE rel_grievances (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      summary text NOT NULL,
      status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'under_review', 'resolved', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX rel_grievances_club_idx ON rel_grievances (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS rel_grievances"],
} as const;
