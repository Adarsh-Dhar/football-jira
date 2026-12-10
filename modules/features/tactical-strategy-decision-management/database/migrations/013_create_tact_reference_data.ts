export const migration = {
  id: "013_create_tact_reference_data",
  name: "Create tact_reference_data",
  up: [
    `CREATE TABLE tact_reference_data (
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
    `CREATE INDEX tact_reference_data_domain_idx ON tact_reference_data (domain, active)`,
  ],
  down: ["DROP TABLE IF EXISTS tact_reference_data"],
} as const;
