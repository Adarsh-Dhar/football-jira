export const migration = {
  id: "004_create_medp_clearance_requests",
  name: "Create medp_clearance_requests",
  up: [
    `CREATE TABLE medp_clearance_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      subject_id uuid NOT NULL,
      request_type text NOT NULL,
      requested_on date,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'scheduled', 'completed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX medp_clearance_requests_club_idx ON medp_clearance_requests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS medp_clearance_requests"],
} as const;
