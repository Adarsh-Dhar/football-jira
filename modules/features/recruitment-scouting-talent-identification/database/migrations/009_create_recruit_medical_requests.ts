export const migration = {
  id: "009_create_recruit_medical_requests",
  name: "Create recruit_medical_requests",
  up: [
    `CREATE TABLE recruit_medical_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      target_id uuid,
      scheduled_at timestamptz,
      status text NOT NULL DEFAULT 'requested'
        CHECK (status IN ('requested', 'scheduled', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX recruit_medical_requests_club_idx ON recruit_medical_requests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS recruit_medical_requests"],
} as const;
