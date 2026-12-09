export const migration = {
  id: "005_create_culture_transport",
  name: "Create culture_transport",
  up: [
    `CREATE TABLE culture_transport (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      event_id uuid NOT NULL,
      transport_ref text,
      pickup_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX culture_transport_club_idx ON culture_transport (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS culture_transport"],
} as const;
