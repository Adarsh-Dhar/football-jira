export const migration = {
  id: "002_create_logi_itineraries",
  name: "Create logi_itineraries",
  up: [
    `CREATE TABLE logi_itineraries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      trip_id uuid NOT NULL,
      title text NOT NULL,
      items jsonb,
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX logi_itineraries_club_idx ON logi_itineraries (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS logi_itineraries"],
} as const;
