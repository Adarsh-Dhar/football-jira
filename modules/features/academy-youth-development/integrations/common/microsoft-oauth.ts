import {
  IntegrationError,
  IntegrationNotConfiguredError,
} from "./errors.ts";

import { requestJson } from "./http-client.ts";

interface MicrosoftTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

export interface MicrosoftOAuthConfig {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  scope?: string;
}

export class MicrosoftClientCredentialsTokenProvider {
  private cachedToken?: string;
  private expiresAt = 0;

  constructor(
    private readonly config: MicrosoftOAuthConfig,
  ) {
    const missing = [
      "tenantId",
      "clientId",
      "clientSecret",
    ].filter(
      (key) =>
        !config[key as keyof MicrosoftOAuthConfig],
    );

    if (missing.length) {
      throw new IntegrationNotConfiguredError(
        "Microsoft OAuth",
        missing,
      );
    }
  }

  async getAccessToken(): Promise<string> {
    if (
      this.cachedToken &&
      Date.now() < this.expiresAt - 60_000
    ) {
      return this.cachedToken;
    }

    const body = new URLSearchParams({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      scope:
        this.config.scope ??
        "https://graph.microsoft.com/.default",
      grant_type: "client_credentials",
    });

    const token =
      await requestJson<MicrosoftTokenResponse>(
        `https://login.microsoftonline.com/${encodeURIComponent(
          this.config.tenantId,
        )}/oauth2/v2.0/token`,
        {
          method: "POST",
          headers: {
            "content-type":
              "application/x-www-form-urlencoded",
          },
          body,
        },
        {
          provider: "Microsoft OAuth",
          retries: 0,
        },
      );

    if (!token.access_token || !token.expires_in) {
      throw new IntegrationError({
        provider: "Microsoft OAuth",
        message: "Token response was incomplete",
      });
    }

    this.cachedToken = token.access_token;

    this.expiresAt =
      Date.now() + token.expires_in * 1000;

    return this.cachedToken;
  }
}
