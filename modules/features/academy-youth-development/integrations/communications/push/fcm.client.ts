import {
  GoogleServiceAccountTokenProvider,
} from "../../common/google-service-account.ts";

import { requestJson } from "../../common/http-client.ts";
import type { HealthCheckResult } from "../../common/provider-port.ts";

export interface PushMessage {
  token: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

export class FirebaseCloudMessagingClient {
  constructor(
    private readonly config: {
      projectId: string;
      tokenProvider: GoogleServiceAccountTokenProvider;
    },
  ) {
    if (!config.projectId) {
      throw new Error(
        "Firebase projectId is required",
      );
    }
  }

  async send(
    input: PushMessage,
  ): Promise<{ name: string }> {
    const accessToken =
      await this.config.tokenProvider.getAccessToken();

    return requestJson(
      `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(
        this.config.projectId,
      )}/messages:send`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${accessToken}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          message: {
            token: input.token,
            notification: {
              title: input.title,
              body: input.body,
            },
            data: input.data,
          },
        }),
      },
      {
        provider: "Firebase Cloud Messaging",
      },
    );
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();
    try {
      // A send requires a registered device token, so the
      // cheapest meaningful check is minting an OAuth token.
      await this.config.tokenProvider.getAccessToken();
      return {
        provider: "fcm",
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: "fcm",
        configured: true,
        healthy: false,
        message:
          error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}
