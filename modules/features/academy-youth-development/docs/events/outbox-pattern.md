# Outbox Pattern

`event_outbox` (migration 030) decouples domain writes from event
delivery:

1. Service writes entity + outbox row **in the same transaction**
   (`database/withTransaction`).
2. A dispatcher job polls `status='pending'` rows ordered by
   `next_attempt_at`.
3. On success → `published`, `published_at` set; on failure →
   `attempts++`, backoff, `last_error`.

## Guarantees

- **Atomicity** — event can't be lost when the entity commits.
- **At-least-once** — consumers must be idempotent.
- **Ordering** — per-aggregate ordering is best-effort via
  `next_attempt_at`; do not rely on strict global order.

## Operations

- `events/event-outbox.ts` provides enqueue/publish helpers.
- Dead letters surface via `last_error` and monitoring; there is
  no automatic DLQ table yet — extend if volume requires.
