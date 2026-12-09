export const migration = {
  id: "004_create_cmd_kpis",
  name: "Create cmd_kpis",
  up: [
    `CREATE TABLE cmd_kpis (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      metric_key text NOT NULL,
      target_value numeric(14,2),
      current_value numeric(14,2),
      period text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cmd_kpis_club_idx ON cmd_kpis (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cmd_kpis"],
} as const;
