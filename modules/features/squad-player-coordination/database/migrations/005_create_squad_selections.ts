export const migration = {
  id: "005_create_squad_selections",
  name: "Create squad_selections",
  up: [
    `CREATE TABLE squad_selections (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      fixture_id uuid NOT NULL,
      player_id uuid NOT NULL,
      selection_type text,
      status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'confirmed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX squad_selections_club_idx ON squad_selections (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS squad_selections"],
} as const;
