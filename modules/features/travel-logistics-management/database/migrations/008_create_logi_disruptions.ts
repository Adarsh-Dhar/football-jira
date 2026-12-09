export const migration = {
  id: "008_create_logi_disruptions",
  name: "Create logi_disruptions",
  up: [
    `CREATE TABLE logi_disruptions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      trip_id uuid NOT NULL,
      description text NOT NULL,
      reported_at timestamptz,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'mitigating', 'resolved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX logi_disruptions_club_idx ON logi_disruptions (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS logi_disruptions"],
} as const;
