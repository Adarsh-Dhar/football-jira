import {
  bearerHeaders,
  requestJson,
} from "../common/http-client.ts";

import type { HealthCheckResult } from "../common/provider-port.ts";

import { IntegrationError } from "../common/errors.ts";

export function buildAtlassianAuthorizeUrl(input: {
  clientId: string;
  redirectUri: string;
  scopes: string[];
  state: string;
}): string {
  const url = new URL(
    "https://auth.atlassian.com/authorize",
  );

  url.searchParams.set(
    "audience",
    "api.atlassian.com",
  );

  url.searchParams.set(
    "client_id",
    input.clientId,
  );

  url.searchParams.set(
    "scope",
    input.scopes.join(" "),
  );

  url.searchParams.set(
    "redirect_uri",
    input.redirectUri,
  );

  url.searchParams.set(
    "state",
    input.state,
  );

  url.searchParams.set(
    "response_type",
    "code",
  );

  url.searchParams.set(
    "prompt",
    "consent",
  );

  return url.toString();
}

export interface AtlassianOAuthTokenSet {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  tokenType?: string;
}

export async function exchangeAtlassianAuthorizationCode(
  input: {
    clientId: string;
    clientSecret: string;
    code: string;
    redirectUri: string;
  },
): Promise<AtlassianOAuthTokenSet> {
  const result = await requestJson<{
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    token_type?: string;
  }>(
    "https://auth.atlassian.com/oauth/token",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        grant_type: "authorization_code",
        client_id: input.clientId,
        client_secret: input.clientSecret,
        code: input.code,
        redirect_uri: input.redirectUri,
      }),
    },
    {
      provider: "Atlassian OAuth",
      retries: 0,
    },
  );

  if (!result.access_token) {
    throw new IntegrationError({
      provider: "Atlassian OAuth",
      message:
        "Access token missing from exchange response",
    });
  }

  return {
    accessToken: result.access_token,
    refreshToken: result.refresh_token,
    expiresIn: result.expires_in,
    tokenType: result.token_type,
  };
}

/**
 * Atlassian rotates refresh tokens.
 * Securely persist the newly returned refresh token.
 */
export async function refreshAtlassianToken(
  input: {
    clientId: string;
    clientSecret: string;
    refreshToken: string;
  },
): Promise<AtlassianOAuthTokenSet> {
  const result = await requestJson<{
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    token_type?: string;
  }>(
    "https://auth.atlassian.com/oauth/token",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        grant_type: "refresh_token",
        client_id: input.clientId,
        client_secret: input.clientSecret,
        refresh_token: input.refreshToken,
      }),
    },
    {
      provider: "Atlassian OAuth",
      retries: 0,
    },
  );

  if (!result.access_token) {
    throw new IntegrationError({
      provider: "Atlassian OAuth",
      message:
        "Access token missing from refresh response",
    });
  }

  return {
    accessToken: result.access_token,
    refreshToken: result.refresh_token,
    expiresIn: result.expires_in,
    tokenType: result.token_type,
  };
}

export class AtlassianClient {
  constructor(
    private readonly config: {
      cloudId: string;
      accessToken: string;
    },
  ) {
    if (
      !config.cloudId ||
      !config.accessToken
    ) {
      throw new Error(
        "Atlassian cloudId and accessToken are required",
      );
    }
  }

  private async jira<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const url =
      `https://api.atlassian.com/ex/jira/` +
      `${encodeURIComponent(this.config.cloudId)}` +
      `/rest/api/3/${path.replace(/^\//, "")}`;

    const headers = new Headers(
      bearerHeaders(this.config.accessToken),
    );

    new Headers(init.headers).forEach(
      (value, key) => headers.set(key, value),
    );

    return requestJson<T>(
      url,
      { ...init, headers },
      { provider: "Atlassian Jira" },
    );
  }

  private async confluence<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const url =
      `https://api.atlassian.com/ex/confluence/` +
      `${encodeURIComponent(this.config.cloudId)}` +
      `/wiki/api/v2/${path.replace(/^\//, "")}`;

    const headers = new Headers(
      bearerHeaders(this.config.accessToken),
    );

    new Headers(init.headers).forEach(
      (value, key) => headers.set(key, value),
    );

    return requestJson<T>(
      url,
      { ...init, headers },
      { provider: "Atlassian Confluence" },
    );
  }

  getJiraIssue(issueKey: string): Promise<unknown> {
    return this.jira(
      `issue/${encodeURIComponent(issueKey)}`,
    );
  }

  createJiraIssue(
    fields: Record<string, unknown>,
  ): Promise<unknown> {
    return this.jira("issue", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({ fields }),
    });
  }

  createConfluencePage(input: {
    spaceId: string;
    title: string;
    storageBody: string;
    parentId?: string;
  }): Promise<unknown> {
    const body: Record<string, unknown> = {
      spaceId: input.spaceId,
      status: "current",
      title: input.title,
      body: {
        representation: "storage",
        value: input.storageBody,
      },
    };

    if (input.parentId) {
      body.parentId = input.parentId;
    }

    return this.confluence("pages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  }

  async rawJiraRequest<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    return this.jira<T>(path, init);
  }

  async rawConfluenceRequest<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    return this.confluence<T>(path, init);
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();
    try {
      await this.jira("myself");
      return {
        provider: "atlassian",
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: "atlassian",
        configured: true,
        healthy: false,
        message:
          error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}
