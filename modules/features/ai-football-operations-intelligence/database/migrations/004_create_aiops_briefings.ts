export const migration = {
  id: "004_create_aiops_briefings",
  name: "Create aiops_briefings",
  up: [
    `CREATE TABLE aiops_briefings (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      title text NOT NULL,
      period_on date,
      storage_key text,
      status text NOT NULL DEFAULT 'requested'
        CHECK (status IN ('requested', 'ready')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX aiops_briefings_club_idx ON aiops_briefings (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS aiops_briefings"],
} as const;
