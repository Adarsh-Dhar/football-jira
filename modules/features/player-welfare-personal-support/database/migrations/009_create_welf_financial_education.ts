export const migration = {
  id: "009_create_welf_financial_education",
  name: "Create welf_financial_education",
  up: [
    `CREATE TABLE welf_financial_education (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      session_on date,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX welf_financial_education_club_idx ON welf_financial_education (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS welf_financial_education"],
} as const;
