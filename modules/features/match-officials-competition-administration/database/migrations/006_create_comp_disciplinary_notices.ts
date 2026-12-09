export const migration = {
  id: "006_create_comp_disciplinary_notices",
  name: "Create comp_disciplinary_notices",
  up: [
    `CREATE TABLE comp_disciplinary_notices (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      notice_ref text NOT NULL,
      issued_on date,
      status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'acknowledged', 'appealed', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comp_disciplinary_notices_club_idx ON comp_disciplinary_notices (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comp_disciplinary_notices"],
} as const;
