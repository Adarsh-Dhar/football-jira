# Communication Providers

## Email — Postmark

- Client: `integrations/communications/email/postmark.client.ts`
- Env: `POSTMARK_SERVER_TOKEN`, `POSTMARK_FROM_EMAIL`,
  `POSTMARK_MESSAGE_STREAM` (default `outbound`).
- Config: `notificationsConfig.email`.

## SMS & WhatsApp — Twilio

- Client: `integrations/communications/messaging/twilio.client.ts`
- Env: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`,
  `TWILIO_FROM_NUMBER`, `TWILIO_WHATSAPP_FROM`.
- Signature validation: `integrations/webhooks/twilio-signature.ts`.
- Config: `notificationsConfig.sms` / `.whatsapp`.

## Push — Firebase Cloud Messaging

- Client: `integrations/communications/push/fcm.client.ts`
- Env: `FIREBASE_PROJECT_ID`.
- Config: `notificationsConfig.push`.

## Usage

Notifications are queued in the `notifications` table and
dispatched by jobs/event handlers — services should not call
providers synchronously for non-critical messages.
