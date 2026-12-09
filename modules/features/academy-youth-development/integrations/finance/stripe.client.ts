import { requestJson } from "../common/http-client.ts";
import type { HealthCheckResult } from "../common/provider-port.ts";

export interface CreatePaymentIntentInput {
  amountMinor: number;
  currency: string;
  description: string;
  academyReference: string;
  metadata?: Record<string, string>;
}

export interface StripePaymentIntent {
  id: string;
  client_secret: string | null;
  status: string;
  amount: number;
  currency: string;
}

export class StripePaymentsClient {
  constructor(
    private readonly config: {
      secretKey: string;
    },
  ) {
    if (!config.secretKey) {
      throw new Error(
        "Stripe secretKey is required",
      );
    }
  }

  createPaymentIntent(
    input: CreatePaymentIntentInput,
    idempotencyKey: string,
  ): Promise<StripePaymentIntent> {
    if (
      !Number.isSafeInteger(input.amountMinor) ||
      input.amountMinor <= 0
    ) {
      throw new Error(
        "amountMinor must be a positive integer in the smallest currency unit",
      );
    }

    if (!/^[a-z]{3}$/i.test(input.currency)) {
      throw new Error(
        "currency must be a three-letter ISO currency code",
      );
    }

    if (!idempotencyKey.trim()) {
      throw new Error(
        "A non-empty idempotencyKey is required",
      );
    }

    const body = new URLSearchParams({
      amount: String(input.amountMinor),
      currency: input.currency.toLowerCase(),
      description: input.description,
      "metadata[academyReference]":
        input.academyReference,
      "automatic_payment_methods[enabled]": "true",
    });

    for (const [key, value] of Object.entries(
      input.metadata ?? {},
    )) {
      body.set(`metadata[${key}]`, value);
    }

    return requestJson(
      "https://api.stripe.com/v1/payment_intents",
      {
        method: "POST",
        headers: {
          authorization:
            `Bearer ${this.config.secretKey}`,
          "content-type":
            "application/x-www-form-urlencoded",
        },
        body,
      },
      {
        provider: "Stripe",
        idempotencyKey,
      },
    );
  }

  getPaymentIntent(
    paymentIntentId: string,
  ): Promise<StripePaymentIntent> {
    return requestJson(
      `https://api.stripe.com/v1/payment_intents/${encodeURIComponent(
        paymentIntentId,
      )}`,
      {
        headers: {
          authorization:
            `Bearer ${this.config.secretKey}`,
        },
      },
      {
        provider: "Stripe",
      },
    );
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();
    try {
      await requestJson(
        "https://api.stripe.com/v1/balance",
        {
          headers: {
            authorization: `Bearer ${this.config.secretKey}`,
          },
        },
        {
          provider: "Stripe",
          timeoutMs: 5_000,
          retries: 0,
        },
      );
      return {
        provider: "stripe",
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: "stripe",
        configured: true,
        healthy: false,
        message:
          error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}
