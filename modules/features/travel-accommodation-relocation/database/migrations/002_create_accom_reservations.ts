export const migration = {
  id: "002_create_accom_reservations",
  name: "Create accom_reservations",
  up: [
    `CREATE TABLE accom_reservations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      accommodation_id uuid NOT NULL,
      trip_id uuid,
      check_in date NOT NULL,
      check_out date NOT NULL,
      status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'cancelled')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX accom_reservations_club_idx ON accom_reservations (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS accom_reservations"],
} as const;
