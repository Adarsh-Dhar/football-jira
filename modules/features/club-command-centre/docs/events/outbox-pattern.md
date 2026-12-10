# Outbox pattern — club command centre

Mutations write the domain row and an `cmd_event_outbox` row
in one transaction, so events cannot be lost between commit and
publish. `events/outbox-runtime.ts` claims pending rows with
`FOR UPDATE SKIP LOCKED`, publishes them and marks `sent` /
`failed` with `attempts`, `next_attempt_at` and `last_error` for
retry. The `maintenance.outbox-dispatch` job runs the relay every
minute; `maintenance.outbox-backlog` reports queue depth.
