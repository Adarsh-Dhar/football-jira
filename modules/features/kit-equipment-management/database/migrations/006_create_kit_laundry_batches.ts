export const migration = {
  id: "006_create_kit_laundry_batches",
  name: "Create kit_laundry_batches",
  up: [
    `CREATE TABLE kit_laundry_batches (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      label text NOT NULL,
      received_on date,
      status text NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'washing', 'ready')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX kit_laundry_batches_club_idx ON kit_laundry_batches (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS kit_laundry_batches"],
} as const;
