export const migration = {
  id: "002_create_perf_training_loads",
  name: "Create perf_training_loads",
  up: [
    `CREATE TABLE perf_training_loads (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      load_date date NOT NULL,
      load_value numeric(14,2),
      load_unit text,
      source_ref text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX perf_training_loads_club_idx ON perf_training_loads (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS perf_training_loads"],
} as const;
