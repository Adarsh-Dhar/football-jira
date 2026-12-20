import { IntegrationNotConfiguredError } from "../../../academy-youth-development/integrations/common/errors.ts";
import type { HealthCheckResult } from "../../../academy-youth-development/integrations/common/provider-port.ts";
import { ApiFootballClient } from "./api-football.client.ts";
import {
  API_FOOTBALL_PROVIDER,
  firstProfileFromSearch,
  mapPlayerEntry,
  mapStatisticsEntry,
} from "./api-football.mapper.ts";
import type {
  ApiFootballPlayerEntryRaw,
  ApiFootballStatisticsEntryRaw,
  ExternalPlayerProfile,
  ExternalPlayerStatistics,
} from "./api-football.types.ts";

export interface ApiFootballProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  cacheTtlSeconds?: number;
  timeoutMs?: number;
  retries?: number;
  /** Injectable for tests; defaults to a plain in-memory Map. */
  cache?: ProviderCache;
}

export interface ProviderCache {
  get(key: string): Promise<unknown | undefined>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
}

/** Minimal in-memory TTL cache used when no shared cache is wired. */
export class MemoryProviderCache implements ProviderCache {
  private readonly store = new Map<
    string,
    { value: unknown; expiresAt: number }
  >();

  async get(key: string): Promise<unknown | undefined> {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (hit.expiresAt <= Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return hit.value;
  }

  async set(key: string, value: unknown, ttlSeconds: number) {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }
}

/**
 * API-Football discovery provider. When no API key is configured the
 * provider stays in an explicit "unavailable" state: every data
 * method throws IntegrationNotConfiguredError and healthCheck()
 * reports configured:false. Nothing here fabricates provider data.
 */
export class ApiFootballProvider {
  readonly provider = API_FOOTBALL_PROVIDER;
  private readonly client?: ApiFootballClient;
  private readonly cache: ProviderCache;
  private readonly cacheTtlSeconds: number;

  constructor(private readonly config: ApiFootballProviderConfig = {}) {
    this.cache = config.cache ?? new MemoryProviderCache();
    this.cacheTtlSeconds = config.cacheTtlSeconds ?? 86_400;
    if (config.apiKey) {
      this.client = new ApiFootballClient({
        apiKey: config.apiKey,
        baseUrl: config.baseUrl,
        timeoutMs: config.timeoutMs,
        retries: config.retries,
      });
    }
  }

  get configured(): boolean {
    return this.client !== undefined;
  }

  private requireClient(): ApiFootballClient {
    if (!this.client) {
      throw new IntegrationNotConfiguredError(API_FOOTBALL_PROVIDER, [
        "API_FOOTBALL_API_KEY",
      ]);
    }
    return this.client;
  }

  async searchPlayers(
    search: string,
    page = 1,
  ): Promise<{ players: ExternalPlayerProfile[]; page: number; hasMore: boolean }> {
    const client = this.requireClient();
    const cacheKey = `players:search:${search.toLowerCase()}:${page}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached as never;

    const res = await client.searchPlayers(search, page);
    const players = firstProfileFromSearch(res.response ?? []);
    const result = {
      players,
      page: res.paging?.current ?? page,
      hasMore:
        (res.paging?.current ?? page) < (res.paging?.total ?? 1),
    };
    await this.cache.set(cacheKey, result, this.cacheTtlSeconds);
    return result;
  }

  async getPlayer(
    providerPlayerId: string,
  ): Promise<ExternalPlayerProfile | null> {
    const client = this.requireClient();
    const id = Number(providerPlayerId);
    if (!Number.isInteger(id) || id <= 0) return null;

    const cacheKey = `players:profile:${id}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached as ExternalPlayerProfile;

    const res = await client.playerById(id);
    const entry = (res.response ?? [])[0] as
      | ApiFootballPlayerEntryRaw
      | undefined;
    const profile = entry ? mapPlayerEntry(entry) : null;
    if (profile) {
      await this.cache.set(cacheKey, profile, this.cacheTtlSeconds);
    }
    return profile;
  }

  async getPlayerStatistics(
    providerPlayerId: string,
    filters: { league?: number; season?: number } = {},
  ): Promise<ExternalPlayerStatistics[]> {
    const client = this.requireClient();
    const id = Number(providerPlayerId);
    if (!Number.isInteger(id) || id <= 0) return [];

    const cacheKey = `players:stats:${id}:${filters.league ?? ""}:${filters.season ?? ""}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached as ExternalPlayerStatistics[];

    const res = await client.playerStatistics(id, filters);
    const fetchedAt = new Date();
    const stats = (res.response ?? []).flatMap((entry) =>
      mapStatisticsEntry(entry as ApiFootballStatisticsEntryRaw, fetchedAt),
    );
    await this.cache.set(cacheKey, stats, this.cacheTtlSeconds);
    return stats;
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();
    if (!this.client) {
      return {
        provider: API_FOOTBALL_PROVIDER,
        configured: false,
        healthy: false,
        message: "API_FOOTBALL_API_KEY is not configured",
        checkedAt,
      };
    }
    try {
      await this.client.status();
      return {
        provider: API_FOOTBALL_PROVIDER,
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: API_FOOTBALL_PROVIDER,
        configured: true,
        healthy: false,
        message: error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}
