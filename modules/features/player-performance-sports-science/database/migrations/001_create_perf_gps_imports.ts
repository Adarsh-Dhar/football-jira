export const migration = {
  id: "001_create_perf_gps_imports",
  name: "Create perf_gps_imports",
  up: [
    `CREATE TABLE perf_gps_imports (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      source text NOT NULL,
      session_ref text,
      imported_at timestamptz,
      status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX perf_gps_imports_club_idx ON perf_gps_imports (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS perf_gps_imports"],
} as const;
