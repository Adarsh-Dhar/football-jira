# Integration Testing

## Scope (planned — services/repositories pending)

- Route → middleware → service → repository → database.
- Outbox write + dispatch round-trip.
- Job handler execution against seeded data.
- Webhook signature verification (`integrations/webhooks/`).

## Setup

- Test database schema built by running `database/migrations`.
- `applySeeds()` with `{ environment: "test", clubId }` for
  reference data + optional dev fixtures.
- Composition root configured with test doubles for the IdP
  verifier and providers.

## Cases to cover per domain

- Happy path CRUD.
- Club isolation (cross-club IDs → 404/403).
- Consent gating for guardian operations.
- Idempotent mutation replay.
- Rate-limit behaviour on public trial endpoint.
