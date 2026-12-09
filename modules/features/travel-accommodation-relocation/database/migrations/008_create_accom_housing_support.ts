export const migration = {
  id: "008_create_accom_housing_support",
  name: "Create accom_housing_support",
  up: [
    `CREATE TABLE accom_housing_support (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      case_id uuid NOT NULL,
      description text,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX accom_housing_support_club_idx ON accom_housing_support (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS accom_housing_support"],
} as const;
