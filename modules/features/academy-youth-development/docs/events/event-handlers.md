# Event Handlers

Handlers live in `events/handlers/` and are registered via
`event-registry.ts` / `event-dispatcher.ts`.

| Handler | Responsibility |
| ------- | -------------- |
| `audit.handler.ts` | Persist domain events to audit trail |
| `notification.handler.ts` | Queue guardian/staff notifications |
| `calendar-sync.handler.ts` | Push sessions/events to calendars |
| `document-processing.handler.ts` | Async document verification pipeline |
| `integration-sync.handler.ts` | Outbound provider sync |
| `player-lifecycle.handler.ts` | Cross-domain player side effects |
| `registration.handler.ts` | Registration downstream effects |
| `reporting.handler.ts` | Report invalidation/generation triggers |
| `safeguarding.handler.ts` | Restricted safeguarding notifications |

## Contract

- `event-handler.types.ts` defines the handler signature.
- Handlers receive the envelope; they must not perform
  long-running work inline — enqueue jobs instead.
- Failures follow `jobs/failure-handling.md` semantics and the
  outbox retry fields.
