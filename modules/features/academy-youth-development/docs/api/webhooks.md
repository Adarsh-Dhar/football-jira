# Webhooks

Inbound provider webhooks are verified by signature validators in
`integrations/webhooks/`:

| Provider | Validator |
| -------- | --------- |
| Stripe | `stripe-signature.ts` (uses `STRIPE_WEBHOOK_SECRET`) |
| Twilio | `twilio-signature.ts` |
| DocuSign Connect | `verifyHmacSha256Base64` in `integrations/common/webhook-security.ts` (uses `DOCUSIGN_CONNECT_HMAC_KEY`) |

## DocuSign Connect

`POST /modules/academy-youth-development/contracts/webhooks/docusign`
receives envelope-completion callbacks. DocuSign Connect signs the
raw request body; the endpoint verifies
`X-DocuSign-Signature-1` (base64 HMAC-SHA256) against
`DOCUSIGN_CONNECT_HMAC_KEY` **before** parsing.

Behaviour:

- Missing/invalid signature → `401`.
- `DOCUSIGN_CONNECT_HMAC_KEY` unset in production → `503`
  (fail closed; in development the check is skipped so local
  Connect simulators work).
- Verified `completed` envelopes mark the contract signed via
  `ContractService.completeSignature`, which requires the
  envelope id to match the one stored at send time.

Configure HMAC signing on the Connect configuration in DocuSign
Admin and set `DOCUSIGN_CONNECT_HMAC_KEY` to the same key.

Webhook endpoints must:

1. Verify the signature before parsing the body.
2. Be idempotent — record `provider + event id` and ignore
   duplicates.
3. Return 2xx quickly; enqueue heavy work via `jobs/` or
   `events/`.

Outbound webhooks are **not currently exposed** by this module;
subscribers consume domain events via the outbox/dispatcher
(see `events/`).
