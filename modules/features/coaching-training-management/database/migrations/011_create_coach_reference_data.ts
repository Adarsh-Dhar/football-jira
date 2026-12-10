export const migration = {
  id: "011_create_coach_reference_data",
  name: "Create coach_reference_data",
  up: [
    `CREATE TABLE coach_reference_data (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid,
      domain text NOT NULL,
      key text NOT NULL,
      label text NOT NULL,
      sort_order integer NOT NULL DEFAULT 0,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (club_id, domain, key)
    )`,
    `CREATE INDEX coach_reference_data_domain_idx ON coach_reference_data (domain, active)`
  ],
  down: ["DROP TABLE IF EXISTS coach_reference_data"],
} as const;
