export const migration = {
  id: "034_create_guardian_device_tokens",
  name: "Create guardian device tokens for push",
  up: [
    `CREATE TABLE guardian_device_tokens (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      guardian_id uuid NOT NULL REFERENCES guardians (id) ON DELETE CASCADE,
      token text NOT NULL,
      platform text NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
      active boolean NOT NULL DEFAULT true,
      last_seen_at timestamptz NOT NULL DEFAULT now(),
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (club_id, token)
    )`,
    `CREATE INDEX guardian_device_tokens_guardian_idx
      ON guardian_device_tokens (club_id, guardian_id) WHERE active`,
  ],
  down: ["DROP TABLE IF EXISTS guardian_device_tokens"],
} as const;
