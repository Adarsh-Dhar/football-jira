# Webhooks

Inbound provider webhooks are verified by signature validators in
`integrations/webhooks/`:

| Provider | Validator |
| -------- | --------- |
| Stripe | `stripe-signature.ts` (uses `STRIPE_WEBHOOK_SECRET`) |
| Twilio | `twilio-signature.ts` |

Webhook endpoints must:

1. Verify the signature before parsing the body.
2. Be idempotent — record `provider + event id` and ignore
   duplicates.
3. Return 2xx quickly; enqueue heavy work via `jobs/` or
   `events/`.

Outbound webhooks are **not currently exposed** by this module;
subscribers consume domain events via the outbox/dispatcher
(see `events/`).
