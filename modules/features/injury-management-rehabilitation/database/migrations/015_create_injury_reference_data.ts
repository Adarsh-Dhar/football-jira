export const migration = {
  id: "015_create_injury_reference_data",
  name: "Create injury_reference_data",
  up: [
    `CREATE TABLE injury_reference_data (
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
    `CREATE INDEX injury_reference_data_domain_idx
       ON injury_reference_data (domain, active)`,
  ],
  down: ["DROP TABLE IF EXISTS injury_reference_data"],
} as const;
