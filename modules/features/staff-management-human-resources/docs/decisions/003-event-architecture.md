# ADR 003 — Event architecture

**Status:** accepted

Domain events use the transactional outbox: written in the same
transaction as the mutation, drained asynchronously by
`outbox-runtime.ts` and the `maintenance.outbox-dispatch` job.
This guarantees at-least-once delivery without dual writes.
