import {
  IntegrationError,
  IntegrationNotConfiguredError,
} from "../common/errors.ts";

import {
  requestJson,
  requestText,
} from "../common/http-client.ts";

import type { HealthCheckResult } from "../common/provider-port.ts";

interface VeoTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export class VeoClient {
  private accessToken?: string;
  private tokenExpiresAt = 0;

  private readonly apiBase: string;

  constructor(
    private readonly config: {
      clientId: string;
      username: string;
      password: string;
      tokenUrl?: string;
      apiBaseUrl?: string;
    },
  ) {
    const missing = [
      "clientId",
      "username",
      "password",
    ].filter(
      (key) =>
        !config[key as keyof typeof config],
    );

    if (missing.length) {
      throw new IntegrationNotConfiguredError(
        "Veo",
        missing,
      );
    }

    this.apiBase = (
      config.apiBaseUrl ??
      "https://api.veo.co.uk/api"
    ).replace(/\/$/, "");
  }

  private async token(): Promise<string> {
    if (
      this.accessToken &&
      Date.now() < this.tokenExpiresAt - 60_000
    ) {
      return this.accessToken;
    }

    const body = new URLSearchParams({
      Username: this.config.username,
      Password: this.config.password,
      Grant_type: "password",
      Client_Id: this.config.clientId,
    });

    const result =
      await requestJson<VeoTokenResponse>(
        this.config.tokenUrl ??
          "https://tokenapi.veo.co.uk/oauth2/token",
        {
          method: "POST",
          headers: {
            "content-type":
              "application/x-www-form-urlencoded",
          },
          body,
        },
        {
          provider: "Veo OAuth",
          retries: 0,
        },
      );

    if (
      !result.access_token ||
      !result.expires_in
    ) {
      throw new IntegrationError({
        provider: "Veo",
        message:
          "Veo token response was incomplete",
      });
    }

    this.accessToken = result.access_token;

    this.tokenExpiresAt =
      Date.now() + result.expires_in * 1000;

    return this.accessToken;
  }

  async createVideo(input: {
    title: string;
    recordedAt?: string;
  }): Promise<{
    id: number | string;
  }> {
    const token = await this.token();

    const result = await requestJson<unknown>(
      `${this.apiBase}/videos/`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          Title: input.title,
          RecordedStamp:
            input.recordedAt ??
            new Date().toISOString(),
        }),
      },
      {
        provider: "Veo",
      },
    );

    const id =
      typeof result === "object" &&
      result !== null &&
      "id" in result
        ? (result as { id: number | string }).id
        : result;

    if (
      typeof id !== "number" &&
      typeof id !== "string"
    ) {
      throw new IntegrationError({
        provider: "Veo",
        message:
          "Veo create-video response did not contain a video ID",
      });
    }

    return { id };
  }

  async getUploadUrl(
    videoId: string | number,
    mimeType: string,
  ): Promise<string> {
    const token = await this.token();

    const url = new URL(
      `${this.apiBase}/videos/${encodeURIComponent(
        String(videoId),
      )}/uploadtoken`,
    );

    url.searchParams.set("mimetype", mimeType);

    const raw = await requestText(
      url,
      {
        headers: {
          authorization: `Bearer ${token}`,
        },
      },
      "Veo",
      20_000,
    );

    let parsed: unknown = raw;

    try {
      parsed = JSON.parse(raw);
    } catch {
      // Provider may return a quoted or plain URL.
    }

    const uploadUrl =
      typeof parsed === "string"
        ? parsed
        : typeof parsed === "object" &&
            parsed !== null &&
            "url" in parsed
          ? String(
              (parsed as { url: unknown }).url,
            )
          : "";

    if (
      !uploadUrl ||
      !/^https:\/\//i.test(uploadUrl)
    ) {
      throw new IntegrationError({
        provider: "Veo",
        message:
          "Veo did not return a valid HTTPS upload URL",
      });
    }

    return uploadUrl;
  }

  async uploadVideo(input: {
    videoId: string | number;
    bytes: Uint8Array;
    mimeType: string;
  }): Promise<void> {
    const uploadUrl = await this.getUploadUrl(
      input.videoId,
      input.mimeType,
    );

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      5 * 60 * 1000,
    );

    try {
      const response = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "x-ms-blob-type": "BlockBlob",
          "content-type": input.mimeType,
        },
        body: input.bytes,
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new IntegrationError({
          provider: "Veo Azure upload",
          message:
            `Video upload failed with HTTP ${response.status}`,
          status: response.status,
          retryable: response.status >= 500,
        });
      }
    } catch (cause) {
      if (cause instanceof IntegrationError) {
        throw cause;
      }

      throw new IntegrationError({
        provider: "Veo Azure upload",
        message:
          "Video upload failed or timed out",
        cause,
        retryable: true,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  async listVideos(input: {
    createdByMe?: boolean;
    pageSize?: number;
    pageNumber?: number;
  } = {}): Promise<unknown> {
    const token = await this.token();

    const url = new URL(
      `${this.apiBase}/videos/v3/get-all`,
    );

    url.searchParams.set(
      "createdByMe",
      String(input.createdByMe ?? true),
    );

    url.searchParams.set(
      "pageSize",
      String(input.pageSize ?? 20),
    );

    url.searchParams.set(
      "pageNumber",
      String(input.pageNumber ?? 1),
    );

    url.searchParams.set(
      "orderByDirection",
      "DESC",
    );

    url.searchParams.set(
      "orderBy",
      "UPLOADEDSTAMP",
    );

    return requestJson(
      url,
      {
        headers: {
          authorization: `Bearer ${token}`,
        },
      },
      {
        provider: "Veo",
      },
    );
  }

  async getDownloadTokens(
    videoId: string | number,
  ): Promise<unknown> {
    const token = await this.token();

    return requestJson(
      `${this.apiBase}/videos/${encodeURIComponent(
        String(videoId),
      )}/downloadtoken`,
      {
        headers: {
          authorization: `Bearer ${token}`,
        },
      },
      {
        provider: "Veo",
      },
    );
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();
    try {
      await this.token();
      return {
        provider: "veo",
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: "veo",
        configured: true,
        healthy: false,
        message:
          error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}
