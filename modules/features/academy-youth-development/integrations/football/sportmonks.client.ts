import { requestJson } from "../common/http-client.ts";
import type { HealthCheckResult } from "../common/provider-port.ts";

export interface SportmonksListResponse<T> {
  data: T[];
  pagination?: unknown;
  meta?: unknown;
}

export class SportmonksFootballClient {
  private readonly baseUrl: string;

  constructor(
    private readonly config: {
      apiToken: string;
      baseUrl?: string;
    },
  ) {
    if (!config.apiToken) {
      throw new Error(
        "Sportmonks apiToken is required",
      );
    }

    this.baseUrl = (
      config.baseUrl ??
      "https://api.sportmonks.com/v3/football"
    ).replace(/\/$/, "");
  }

  private get<T>(
    path: string,
    query: Record<
      string,
      string | number | undefined
    > = {},
  ): Promise<T> {
    const url = new URL(
      `${this.baseUrl}/${path.replace(/^\//, "")}`,
    );

    for (const [key, value] of Object.entries(
      query,
    )) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }

    return requestJson<T>(
      url,
      {
        headers: {
          Authorization: this.config.apiToken,
          accept: "application/json",
        },
      },
      {
        provider: "Sportmonks",
      },
    );
  }

  fixtures(
    query: {
      date?: string;
      include?: string;
      page?: number;
      perPage?: number;
    } = {},
  ): Promise<SportmonksListResponse<unknown>> {
    return this.get("fixtures", {
      date: query.date,
      include: query.include,
      page: query.page,
      per_page: query.perPage,
    });
  }

  fixtureById(
    id: number,
    include?: string,
  ): Promise<unknown> {
    return this.get(`fixtures/${id}`, {
      include,
    });
  }

  teams(
    query: {
      include?: string;
      page?: number;
    } = {},
  ): Promise<SportmonksListResponse<unknown>> {
    return this.get("teams", {
      include: query.include,
      page: query.page,
    });
  }

  players(
    query: {
      include?: string;
      page?: number;
    } = {},
  ): Promise<SportmonksListResponse<unknown>> {
    return this.get("players", {
      include: query.include,
      page: query.page,
    });
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();
    try {
      await this.get("lifecycle");
      return {
        provider: "sportmonks",
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: "sportmonks",
        configured: true,
        healthy: false,
        message:
          error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}
