// Shared operations outbox: domain modules write approval lifecycle
// events (shared.approval.requested/decided) here so the shared
// consumer registry can project them into tasks, notifications and
// the approval back-write consumers. The shared relay scans this
// table like every other <prefix>_event_outbox source.
//
// Shape matches appendOutboxEvent's INSERT (club_id, event_type,
// payload) plus the id/created_at columns SharedEventRelay.scan
// requires.

export const migration = {
  id: "017_shared_event_outbox",
  name: "Shared operations event outbox",
  up: [
    `CREATE TABLE shared_event_outbox (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      event_type text NOT NULL,
      payload jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX shared_event_outbox_club_idx
       ON shared_event_outbox (club_id, created_at)`,
  ],
  down: ["DROP TABLE IF EXISTS shared_event_outbox"],
} as const;
