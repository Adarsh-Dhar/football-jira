export const migration = {
  id: "005_create_perf_fitness_results",
  name: "Create perf_fitness_results",
  up: [
    `CREATE TABLE perf_fitness_results (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      test_id uuid NOT NULL,
      player_id uuid NOT NULL,
      result_value numeric(14,2),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX perf_fitness_results_club_idx ON perf_fitness_results (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS perf_fitness_results"],
} as const;
