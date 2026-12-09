export const migration = {
  id: "008_create_squad_emergency_contacts",
  name: "Create squad_emergency_contacts",
  up: [
    `CREATE TABLE squad_emergency_contacts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      contact_name text NOT NULL,
      relationship text,
      phone text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX squad_emergency_contacts_club_idx ON squad_emergency_contacts (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS squad_emergency_contacts"],
} as const;
