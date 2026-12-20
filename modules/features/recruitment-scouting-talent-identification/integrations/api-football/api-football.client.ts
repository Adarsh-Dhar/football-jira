import { requestJson } from "../../../academy-youth-development/integrations/common/http-client.ts";
import type {
  ApiFootballPlayerEntryRaw,
  ApiFootballResponse,
  ApiFootballStatisticsEntryRaw,
} from "./api-football.types.ts";

const PROVIDER = "api-football";

/**
 * Thin typed client for the API-Football v3 REST API. Authentication
 * uses the `x-apisports-key` header; the key never leaves the
 * backend. All calls go through the shared requestJson helper, which
 * supplies timeouts, bounded retries and Retry-After handling.
 */
export class ApiFootballClient {
  private readonly baseUrl: string;

  constructor(
    private readonly config: {
      apiKey: string;
      baseUrl?: string;
      timeoutMs?: number;
      retries?: number;
    },
  ) {
    if (!config.apiKey) {
      throw new Error("API-Football apiKey is required");
    }
    this.baseUrl = (config.baseUrl ?? "https://v3.football.api-sports.io")
      .replace(/\/$/, "");
  }

  private get<T>(
    path: string,
    query: Record<string, string | number | undefined> = {},
  ): Promise<ApiFootballResponse<T>> {
    const url = new URL(
      `${this.baseUrl}/${path.replace(/^\//, "")}`,
    );
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }

    return requestJson<ApiFootballResponse<T>>(
      url,
      {
        headers: {
          "x-apisports-key": this.config.apiKey,
          accept: "application/json",
        },
      },
      {
        provider: PROVIDER,
        timeoutMs: this.config.timeoutMs,
        retries: this.config.retries,
      },
    );
  }

  /** Account/plan status probe used by healthCheck(). */
  status(): Promise<ApiFootballResponse<unknown>> {
    return this.get("status");
  }

  /** Player search by name. API-Football returns up to 20/page. */
  searchPlayers(
    search: string,
    page = 1,
  ): Promise<ApiFootballResponse<ApiFootballPlayerEntryRaw>> {
    return this.get("players", { search, page });
  }

  /** Full player profile(s) by provider player id. */
  playerById(
    playerId: number,
  ): Promise<ApiFootballResponse<ApiFootballPlayerEntryRaw>> {
    return this.get("players", { id: playerId });
  }

  /**
   * Season statistics for one player. `league` and `season` are
   * optional upstream; omitting them returns every competition the
   * provider covers for that player/season.
   */
  playerStatistics(
    playerId: number,
    filters: { league?: number; season?: number } = {},
  ): Promise<ApiFootballResponse<ApiFootballStatisticsEntryRaw>> {
    return this.get("players/statistics", {
      player: playerId,
      league: filters.league,
      season: filters.season,
    });
  }
}
