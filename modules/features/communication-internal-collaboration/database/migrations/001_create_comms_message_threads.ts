export const migration = {
  id: "001_create_comms_message_threads",
  name: "Create comms_message_threads",
  up: [
    `CREATE TABLE comms_message_threads (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      department_id uuid,
      created_by_id uuid,
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX comms_message_threads_club_idx ON comms_message_threads (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS comms_message_threads"],
} as const;
