export const migration = {
  id: "003_create_media_accreditations",
  name: "Create media_accreditations",
  up: [
    `CREATE TABLE media_accreditations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      outlet text,
      fixture_id uuid,
      applicant text,
      status text NOT NULL DEFAULT 'applied'
        CHECK (status IN ('applied', 'approved', 'declined')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX media_accreditations_club_idx ON media_accreditations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS media_accreditations"],
} as const;
