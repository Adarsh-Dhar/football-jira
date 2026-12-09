export const migration = {
  id: "005_create_cevent_hospitality_packages",
  name: "Create cevent_hospitality_packages",
  up: [
    `CREATE TABLE cevent_hospitality_packages (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      name text NOT NULL,
      description text,
      capacity integer,
      price numeric(14,2),
      status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'on_sale', 'closed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX cevent_hospitality_packages_club_idx ON cevent_hospitality_packages (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS cevent_hospitality_packages"],
} as const;
