# Outbox pattern — match officials competition administration

Mutations write the domain row and an `comp_event_outbox` row
in one transaction, so events cannot be lost between commit and
publish. `events/outbox-runtime.ts` claims pending rows with
`FOR UPDATE SKIP LOCKED`, publishes them and marks `sent` /
`failed` with `attempts`, `next_attempt_at` and `last_error` for
retry. The `maintenance.outbox-dispatch` job runs the relay every
minute; `maintenance.outbox-backlog` reports queue depth.
