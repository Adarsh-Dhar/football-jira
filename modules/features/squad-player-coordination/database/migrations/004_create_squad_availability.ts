export const migration = {
  id: "004_create_squad_availability",
  name: "Create squad_availability",
  up: [
    `CREATE TABLE squad_availability (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      availability_status text NOT NULL,
      source_module text NOT NULL,
      effective_from date,
      status text NOT NULL DEFAULT 'current' CHECK (status IN ('current', 'superseded')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX squad_availability_club_idx ON squad_availability (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS squad_availability"],
} as const;
