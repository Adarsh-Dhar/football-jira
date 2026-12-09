import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

import { IntegrationError } from "./errors.ts";

/**
 * Verify a provider webhook using HMAC-SHA256
 * over the exact raw request bytes.
 */
export function verifyHmacSha256(input: {
  rawBody: Buffer | string;
  signature: string | undefined;
  secret: string;
  provider: string;
  prefix?: string;
}): void {
  if (!input.signature) {
    throw new IntegrationError({
      provider: input.provider,
      message: "Webhook signature header is missing",
    });
  }

  const expected = createHmac(
    "sha256",
    input.secret,
  )
    .update(input.rawBody)
    .digest("hex");

  const received = input.signature
    .replace(input.prefix ?? "", "")
    .trim();

  const expectedBuffer = Buffer.from(
    expected,
    "hex",
  );

  const receivedBuffer = Buffer.from(
    received,
    "hex",
  );

  if (
    expectedBuffer.length !== receivedBuffer.length ||
    !timingSafeEqual(expectedBuffer, receivedBuffer)
  ) {
    throw new IntegrationError({
      provider: input.provider,
      message:
        "Webhook signature verification failed",
    });
  }
}

/**
 * Verify a DocuSign Connect webhook. Connect sends
 * X-DocuSign-Signature-1 as a base64-encoded HMAC-SHA256 of the
 * raw request body keyed by the Connect HMAC key.
 */
export function verifyHmacSha256Base64(input: {
  rawBody: Buffer | string;
  signature: string | undefined;
  secret: string;
  provider: string;
}): void {
  if (!input.signature) {
    throw new IntegrationError({
      provider: input.provider,
      message: "Webhook signature header is missing",
    });
  }
  const expected = createHmac("sha256", input.secret)
    .update(input.rawBody)
    .digest();
  const received = Buffer.from(input.signature.trim(), "base64");
  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    throw new IntegrationError({
      provider: input.provider,
      message: "Webhook signature verification failed",
    });
  }
}

/**
 * Reject replayed/stale webhook timestamps
 * after signature verification.
 */
export function assertFreshWebhookTimestamp(
  timestampSeconds: number,
  toleranceSeconds = 300,
): void {
  if (
    !Number.isFinite(timestampSeconds) ||
    Math.abs(Date.now() / 1000 - timestampSeconds) >
      toleranceSeconds
  ) {
    throw new IntegrationError({
      provider: "webhook",
      message:
        "Webhook timestamp is outside the allowed tolerance",
    });
  }
}
