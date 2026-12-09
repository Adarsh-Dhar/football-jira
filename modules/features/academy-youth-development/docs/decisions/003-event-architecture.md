# ADR 003 — Event Architecture

## Status

**Accepted.**

## Decision

Domain events use a **transactional outbox**:

- `event_outbox` table (migration 030) written in the same
  transaction as the domain change.
- `events/event-dispatcher.ts` + handlers deliver to
  subscribers (notifications, calendar sync, integration sync,
  audit, reporting).
- At-least-once delivery; handlers must be idempotent.

## Rationale

- Guarantees no lost events when DB commits but process crashes.
- Decouples domain writes from slow/unreliable integrations.
- Single mechanism serves audit, notifications and provider sync.

## Consequences

- Requires the dispatcher job to run continuously.
- Payloads must be self-contained and PII-aware (no safeguarding
  restricted details).
- Ordering is per-aggregate best-effort only.
