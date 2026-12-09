# Event Envelope

Events flow through `events/event.types.ts` and the registry
(`event-registry.ts`). The persisted outbox row (migration 030)
carries:

| Field | Meaning |
| ----- | ------- |
| `event_name` | e.g. `academy.player.created` |
| `aggregate_type` / `aggregate_id` | Owning entity |
| `payload` | Event-specific JSONB body |
| `club_id` | Tenant scope (nullable for global) |
| `status` | pending → published / failed |
| `attempts`, `next_attempt_at`, `last_error` | Retry state |

## Rules

- Payloads must be self-contained — subscribers must not need to
  re-query for core facts.
- Never include safeguarding `restricted_details`, secrets or
  full medical records.
- Include `club_id`, timestamps and actor where relevant.
- Handlers must be idempotent (at-least-once delivery).
