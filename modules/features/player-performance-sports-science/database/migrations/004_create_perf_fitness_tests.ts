export const migration = {
  id: "004_create_perf_fitness_tests",
  name: "Create perf_fitness_tests",
  up: [
    `CREATE TABLE perf_fitness_tests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      test_name text NOT NULL,
      scheduled_on date,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX perf_fitness_tests_club_idx ON perf_fitness_tests (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS perf_fitness_tests"],
} as const;
