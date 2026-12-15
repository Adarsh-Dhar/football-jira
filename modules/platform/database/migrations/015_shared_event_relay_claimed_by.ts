// Worker ownership for shared relay claims.
//
// shared_event_relay_attempts gains claimed_by so a claim records
// WHICH relay worker holds it. Combined with the existing
// claimed_until lease this gives:
//   - worker-specific claim ownership (only the claimant may
//     schedule a retry or complete the row),
//   - safe lease recovery (an expired lease can be retaken by any
//     worker, which then stamps its own claimed_by),
//   - multi-worker concurrency safety when several backend
//     instances run the shared relay.

export const migration = {
  id: "015_shared_event_relay_claimed_by",
  name: "Add claimed_by worker ownership to shared_event_relay_attempts",
  up: [
    `ALTER TABLE shared_event_relay_attempts
       ADD COLUMN claimed_by text`,
    `CREATE INDEX shared_event_relay_attempts_claimed_by_idx
       ON shared_event_relay_attempts (claimed_by)
       WHERE claimed_by IS NOT NULL`,
  ],
  down: [
    `DROP INDEX IF EXISTS shared_event_relay_attempts_claimed_by_idx`,
    `ALTER TABLE shared_event_relay_attempts DROP COLUMN IF EXISTS claimed_by`,
  ],
} as const;
