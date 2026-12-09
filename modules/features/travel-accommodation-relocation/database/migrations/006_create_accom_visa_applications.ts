export const migration = {
  id: "006_create_accom_visa_applications",
  name: "Create accom_visa_applications",
  up: [
    `CREATE TABLE accom_visa_applications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      person_id uuid NOT NULL,
      visa_type text NOT NULL,
      submitted_on date,
      decision_on date,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'rejected')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX accom_visa_applications_club_idx ON accom_visa_applications (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS accom_visa_applications"],
} as const;
