export const migration = {
  id: "006_create_cevent_partners",
  name: "Create cevent_partners",
  up: [
    `CREATE TABLE cevent_partners (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      partner_type text,
      contact_name text,
      contact_email text,
      status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cevent_partners_club_idx ON cevent_partners (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cevent_partners"],
} as const;
