export const migration = {
  id: "008_create_elig_squad_alerts",
  name: "Create elig_squad_alerts",
  up: [
    `CREATE TABLE elig_squad_alerts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      player_id uuid NOT NULL,
      alert_type text NOT NULL,
      raised_at timestamptz,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX elig_squad_alerts_club_idx ON elig_squad_alerts (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS elig_squad_alerts"],
} as const;
