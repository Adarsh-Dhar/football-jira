import { JWT } from "google-auth-library";

import {
  IntegrationError,
  IntegrationNotConfiguredError,
} from "./errors.ts";

export interface GoogleServiceAccountConfig {
  clientEmail: string;
  privateKey: string;
  subject?: string;
}

export class GoogleServiceAccountTokenProvider {
  private readonly client: JWT;

  private cachedToken?: string;
  private expiresAt = 0;

  constructor(
    config: GoogleServiceAccountConfig,
    scopes: string[],
  ) {
    if (
      !config.clientEmail ||
      !config.privateKey ||
      scopes.length === 0
    ) {
      throw new IntegrationNotConfiguredError(
        "Google service account",
        ["clientEmail", "privateKey", "scopes"],
      );
    }

    this.client = new JWT({
      email: config.clientEmail,
      key: config.privateKey.replace(/\\n/g, "\n"),
      scopes,
      subject: config.subject,
    });
  }

  async getAccessToken(): Promise<string> {
    if (
      this.cachedToken &&
      Date.now() < this.expiresAt - 60_000
    ) {
      return this.cachedToken;
    }

    const credentials = await this.client.authorize();

    if (!credentials.access_token) {
      throw new IntegrationError({
        provider: "Google OAuth",
        message:
          "Google authorization did not return an access token",
      });
    }

    this.cachedToken = credentials.access_token;

    this.expiresAt =
      credentials.expiry_date ??
      Date.now() + 3_600_000;

    return this.cachedToken;
  }
}
