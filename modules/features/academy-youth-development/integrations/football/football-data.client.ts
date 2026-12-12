import {
  IntegrationError,
  IntegrationNotConfiguredError,
} from "../common/errors.ts";

import {
  requestJson,
} from "../common/http-client.ts";

import { optionalEnv } from "../common/env.ts";

import {
  ContractOnlyProvider,
  type HealthCheckResult,
} from "../common/provider-port.ts";

import type {
  CompetitionPort,
  OfficialPlayerRegistration,
} from "./ports.ts";

const DEFAULT_BASE_URL = "https://api.football-data.org/v4";

const FREE_TIER_REQUESTS_PER_MINUTE = 10;
const RATE_LIMIT_WINDOW_MS = 60_000;

class RateLimiter {
  private timestamps: number[] = [];

  constructor(
    private readonly maxPerWindow = FREE_TIER_REQUESTS_PER_MINUTE,
    private readonly windowMs = RATE_LIMIT_WINDOW_MS,
  ) {}

  async acquire(): Promise<void> {
    const now = Date.now();

    this.timestamps = this.timestamps.filter(
      (timestamp) => now - timestamp < this.windowMs,
    );

    if (this.timestamps.length >= this.maxPerWindow) {
      const oldest = this.timestamps[0] ?? now;
      const waitMs =
        this.windowMs - (now - oldest) + 50;

      await new Promise((resolve) =>
        setTimeout(resolve, Math.max(waitMs, 0)),
      );

      return this.acquire();
    }

    this.timestamps.push(now);
  }
}

export interface FootballDataMatchList {
  filters?: Record<string, unknown>;
  resultSet?: Record<string, unknown>;
  matches?: unknown[];
}

export class FootballDataClient {
  private readonly baseUrl: string;
  private readonly limiter: RateLimiter;

  constructor(
    private readonly config: {
      apiKey: string;
      baseUrl?: string;
      maxRequestsPerMinute?: number;
      rateLimitWindowMs?: number;
    },
  ) {
    if (!config.apiKey) {
      throw new IntegrationNotConfiguredError(
        "football-data.org",
        ["apiKey"],
      );
    }

    this.baseUrl = (
      config.baseUrl ?? DEFAULT_BASE_URL
    ).replace(/\/$/, "");

    this.limiter = new RateLimiter(
      config.maxRequestsPerMinute ??
        FREE_TIER_REQUESTS_PER_MINUTE,
      config.rateLimitWindowMs ?? RATE_LIMIT_WINDOW_MS,
    );
  }

  private async get<T>(
    path: string,
    query: Record<
      string,
      string | number | undefined
    > = {},
  ): Promise<T> {
    await this.limiter.acquire();

    const url = new URL(
      `${this.baseUrl}/${path.replace(/^\//, "")}`,
    );

    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }

    return requestJson<T>(
      url,
      {
        headers: {
          "x-auth-token": this.config.apiKey,
          accept: "application/json",
        },
      },
      {
        provider: "football-data.org",
      },
    );
  }

  teamMatches(
    teamId: string,
    query: {
      dateFrom?: string;
      dateTo?: string;
      status?: string;
      limit?: number;
    } = {},
  ): Promise<FootballDataMatchList> {
    return this.get<FootballDataMatchList>(
      `teams/${encodeURIComponent(teamId)}/matches`,
      {
        dateFrom: query.dateFrom,
        dateTo: query.dateTo,
        status: query.status,
        limit: query.limit,
      },
    );
  }

  competitions(query: {
    limit?: number;
  } = {}): Promise<unknown> {
    return this.get("competitions", {
      limit: query.limit,
    });
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();

    try {
      await this.competitions({ limit: 1 });

      return {
        provider: "football-data.org",
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: "football-data.org",
        configured: true,
        healthy: false,
        message:
          error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}

export class FootballDataCompetitionProvider
  extends ContractOnlyProvider
  implements CompetitionPort
{
  readonly provider = "football-data.org";

  private readonly apiKey?: string;
  private clientInstance?: FootballDataClient;

  constructor() {
    super();

    this.apiKey = optionalEnv("FOOTBALL_DATA_API_KEY");
  }

  private get configured(): boolean {
    return Boolean(this.apiKey);
  }

  private get client(): FootballDataClient {
    if (!this.clientInstance) {
      if (!this.apiKey) {
        throw new IntegrationError({
          provider: this.provider,
          message:
            "football-data.org is not configured. Set FOOTBALL_DATA_API_KEY.",
        });
      }

      this.clientInstance = new FootballDataClient({
        apiKey: this.apiKey,
        baseUrl: optionalEnv("FOOTBALL_DATA_BASE_URL"),
      });
    }

    return this.clientInstance;
  }

  async getFixtures(
    teamExternalId: string,
    from?: string,
    to?: string,
  ): Promise<unknown[]> {
    const result = await this.client.teamMatches(
      teamExternalId,
      {
        dateFrom: from,
        dateTo: to,
      },
    );

    return result.matches ?? [];
  }

  async getCompetitionEligibility(): Promise<OfficialPlayerRegistration> {
    throw new IntegrationError({
      provider: this.provider,
      message:
        "football-data.org does not expose player eligibility or registration data; use the governing-body registration provider",
    });
  }

  override async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();

    if (!this.configured) {
      return {
        provider: this.provider,
        configured: false,
        healthy: false,
        message:
          "Set FOOTBALL_DATA_API_KEY to enable the football-data.org competition adapter.",
        checkedAt,
      };
    }

    return this.client.healthCheck();
  }
}
