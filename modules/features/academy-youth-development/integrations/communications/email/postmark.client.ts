import { requestJson } from "../../common/http-client.ts";
import type { HealthCheckResult } from "../../common/provider-port.ts";

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  textBody?: string;
  htmlBody?: string;
  cc?: string[];
  bcc?: string[];
  replyTo?: string;
  tag?: string;
  metadata?: Record<string, string>;
}

export class PostmarkEmailClient {
  constructor(
    private readonly config: {
      serverToken: string;
      fromEmail: string;
      messageStream?: string;
    },
  ) {
    if (
      !config.serverToken ||
      !config.fromEmail
    ) {
      throw new Error(
        "Postmark serverToken and fromEmail are required",
      );
    }
  }

  send(
    input: SendEmailInput,
  ): Promise<{
    MessageID: string;
    SubmittedAt: string;
    ErrorCode: number;
    Message: string;
  }> {
    if (!input.textBody && !input.htmlBody) {
      throw new Error(
        "Provide textBody or htmlBody",
      );
    }

    const recipients = Array.isArray(input.to)
      ? input.to.join(",")
      : input.to;

    return requestJson(
      "https://api.postmarkapp.com/email",
      {
        method: "POST",
        headers: {
          "X-Postmark-Server-Token":
            this.config.serverToken,
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          From: this.config.fromEmail,
          To: recipients,
          Cc: input.cc?.join(","),
          Bcc: input.bcc?.join(","),
          Subject: input.subject,
          TextBody: input.textBody,
          HtmlBody: input.htmlBody,
          ReplyTo: input.replyTo,
          Tag: input.tag,
          Metadata: input.metadata,
          MessageStream:
            this.config.messageStream ?? "outbound",
        }),
      },
      {
        provider: "Postmark",
      },
    );
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();
    try {
      await requestJson(
        "https://api.postmarkapp.com/server",
        {
          headers: {
            "X-Postmark-Server-Token":
              this.config.serverToken,
            accept: "application/json",
          },
        },
        {
          provider: "Postmark",
          timeoutMs: 5_000,
          retries: 0,
        },
      );
      return {
        provider: "postmark",
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: "postmark",
        configured: true,
        healthy: false,
        message:
          error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}
