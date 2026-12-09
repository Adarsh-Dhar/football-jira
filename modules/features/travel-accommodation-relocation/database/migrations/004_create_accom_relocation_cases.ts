export const migration = {
  id: "004_create_accom_relocation_cases",
  name: "Create accom_relocation_cases",
  up: [
    `CREATE TABLE accom_relocation_cases (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      person_id uuid NOT NULL,
      person_type text NOT NULL,
      arrival_on date,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX accom_relocation_cases_club_idx ON accom_relocation_cases (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS accom_relocation_cases"],
} as const;
