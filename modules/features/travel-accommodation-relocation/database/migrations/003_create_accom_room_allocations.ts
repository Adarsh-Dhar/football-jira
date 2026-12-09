export const migration = {
  id: "003_create_accom_room_allocations",
  name: "Create accom_room_allocations",
  up: [
    `CREATE TABLE accom_room_allocations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      reservation_id uuid NOT NULL,
      person_id uuid NOT NULL,
      room_label text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX accom_room_allocations_club_idx ON accom_room_allocations (club_id)`
  ],
  down: ["DROP TABLE IF EXISTS accom_room_allocations"],
} as const;
