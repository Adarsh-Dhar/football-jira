import { requestJson } from "../../common/http-client.ts";
import type { HealthCheckResult } from "../../common/provider-port.ts";

interface TwilioMessageResponse {
  sid: string;
  status: string;
  to: string;
  from: string;
  error_code?: number | null;
}

export class TwilioMessagingClient {
  constructor(
    private readonly config: {
      accountSid: string;
      authToken: string;
      smsFrom: string;
      whatsappFrom?: string;
    },
  ) {
    if (
      !config.accountSid ||
      !config.authToken ||
      !config.smsFrom
    ) {
      throw new Error(
        "Twilio accountSid, authToken and smsFrom are required",
      );
    }
  }

  private sendMessage(input: {
    to: string;
    from: string;
    body: string;
  }): Promise<TwilioMessageResponse> {
    const auth = Buffer.from(
      `${this.config.accountSid}:${this.config.authToken}`,
    ).toString("base64");

    const form = new URLSearchParams({
      To: input.to,
      From: input.from,
      Body: input.body,
    });

    return requestJson<TwilioMessageResponse>(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
        this.config.accountSid,
      )}/Messages.json`,
      {
        method: "POST",
        headers: {
          authorization: `Basic ${auth}`,
          "content-type":
            "application/x-www-form-urlencoded",
        },
        body: form,
      },
      {
        provider: "Twilio",
      },
    );
  }

  sendSms(
    to: string,
    body: string,
  ): Promise<TwilioMessageResponse> {
    return this.sendMessage({
      to,
      from: this.config.smsFrom,
      body,
    });
  }

  sendWhatsApp(
    toE164: string,
    body: string,
  ): Promise<TwilioMessageResponse> {
    if (!this.config.whatsappFrom) {
      throw new Error(
        "Twilio whatsappFrom is not configured",
      );
    }

    const to = toE164.startsWith("whatsapp:")
      ? toE164
      : `whatsapp:${toE164}`;

    const from = this.config.whatsappFrom.startsWith(
      "whatsapp:",
    )
      ? this.config.whatsappFrom
      : `whatsapp:${this.config.whatsappFrom}`;

    return this.sendMessage({
      to,
      from,
      body,
    });
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();
    const auth = Buffer.from(
      `${this.config.accountSid}:${this.config.authToken}`,
    ).toString("base64");
    try {
      await requestJson(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
          this.config.accountSid,
        )}.json`,
        {
          headers: {
            authorization: `Basic ${auth}`,
            accept: "application/json",
          },
        },
        {
          provider: "Twilio",
          timeoutMs: 5_000,
          retries: 0,
        },
      );
      return {
        provider: "twilio",
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: "twilio",
        configured: true,
        healthy: false,
        message:
          error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}
