import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

import {
  IntegrationError,
} from "../common/errors.ts";

/**
 * Verify Stripe signatures against the untouched raw HTTP body.
 *
 * Do not pass JSON.stringify(req.body).
 * Capture the original raw request bytes in your HTTP server.
 */
export function verifyStripeWebhook(input: {
  rawBody: Buffer | string;
  signatureHeader: string | undefined;
  endpointSecret: string;
  toleranceSeconds?: number;
}): Record<string, unknown> {
  if (!input.signatureHeader) {
    throw new IntegrationError({
      provider: "Stripe webhook",
      message: "Stripe-Signature header is missing",
    });
  }

  const parts = input.signatureHeader
    .split(",")
    .map((part) => part.trim());

  const timestampPart = parts.find(
    (part) => part.startsWith("t="),
  );

  const timestamp = timestampPart
    ? Number(timestampPart.slice(2))
    : NaN;

  const signatures = parts
    .filter((part) => part.startsWith("v1="))
    .map((part) => part.slice(3));

  if (
    !Number.isFinite(timestamp) ||
    signatures.length === 0
  ) {
    throw new IntegrationError({
      provider: "Stripe webhook",
      message:
        "Stripe-Signature header is malformed",
    });
  }

  if (
    Math.abs(Date.now() / 1000 - timestamp) >
    (input.toleranceSeconds ?? 300)
  ) {
    throw new IntegrationError({
      provider: "Stripe webhook",
      message:
        "Stripe webhook timestamp is outside the allowed tolerance",
    });
  }

  const payload = Buffer.isBuffer(input.rawBody)
    ? input.rawBody.toString("utf8")
    : input.rawBody;

  const expected = createHmac(
    "sha256",
    input.endpointSecret,
  )
    .update(`${timestamp}.${payload}`, "utf8")
    .digest();

  const valid = signatures.some((candidate) => {
    if (!/^[a-f0-9]{64}$/i.test(candidate)) {
      return false;
    }

    const received = Buffer.from(
      candidate,
      "hex",
    );

    return (
      received.length === expected.length &&
      timingSafeEqual(received, expected)
    );
  });

  if (!valid) {
    throw new IntegrationError({
      provider: "Stripe webhook",
      message:
        "Stripe webhook signature verification failed",
    });
  }

  try {
    return JSON.parse(
      payload,
    ) as Record<string, unknown>;
  } catch (cause) {
    throw new IntegrationError({
      provider: "Stripe webhook",
      message:
        "Verified Stripe payload is not valid JSON",
      cause,
    });
  }
}
