import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

import {
  IntegrationError,
} from "../common/errors.ts";

/**
 * Validate an x-www-form-urlencoded Twilio webhook.
 *
 * requestUrl must be the exact externally visible URL
 * configured in Twilio, including its query string.
 *
 * For JSON webhook payloads or more complex cases,
 * use Twilio's official SDK validator.
 */
export function verifyTwilioFormWebhook(input: {
  requestUrl: string;

  formParameters: Record<
    string,
    string | number | boolean
  >;

  signatureHeader: string | undefined;
  authToken: string;
}): void {
  if (!input.signatureHeader) {
    throw new IntegrationError({
      provider: "Twilio webhook",
      message:
        "X-Twilio-Signature header is missing",
    });
  }

  if (!input.requestUrl.startsWith("https://")) {
    throw new IntegrationError({
      provider: "Twilio webhook",
      message:
        "Twilio webhook URL must use HTTPS",
    });
  }

  const data = Object.keys(
    input.formParameters,
  )
    .sort()
    .reduce((result, key) => {
      const value = input.formParameters[key];

      return result + key + String(value);
    }, input.requestUrl);

  const expected = createHmac(
    "sha1",
    input.authToken,
  )
    .update(data, "utf8")
    .digest();

  const received = Buffer.from(
    input.signatureHeader,
    "base64",
  );

  if (
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  ) {
    throw new IntegrationError({
      provider: "Twilio webhook",
      message:
        "Twilio webhook signature verification failed",
    });
  }
}
