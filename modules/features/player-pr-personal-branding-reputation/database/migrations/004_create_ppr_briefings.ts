export const migration = {
  id: "004_create_ppr_briefings",
  name: "Create ppr_briefings",
  up: [
    `CREATE TABLE ppr_briefings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      appearance_id uuid NOT NULL,
      content_ref text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX ppr_briefings_club_idx ON ppr_briefings (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS ppr_briefings"],
} as const;
