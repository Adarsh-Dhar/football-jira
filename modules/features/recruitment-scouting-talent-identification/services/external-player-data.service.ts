import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { env } from "../../academy-youth-development/config/env.ts";
import { integrationsConfig } from "../../academy-youth-development/config/integrations.config.ts";
import { IntegrationNotConfiguredError } from "../../academy-youth-development/integrations/common/errors.ts";
import {
  ApiFootballProvider,
} from "../integrations/api-football/api-football.provider.ts";
import { API_FOOTBALL_PROVIDER } from "../integrations/api-football/api-football.mapper.ts";
import type {
  ExternalPlayerProfile,
  ExternalPlayerStatistics,
} from "../integrations/api-football/api-football.types.ts";
import {
  ExternalPlayerDataRepository,
  toExternalPlayerLink,
  toStatisticsSnapshot,
} from "../repositories/external-player-data.repository.ts";
import { TargetsService } from "./targets.service.ts";
import {
  externalPlayersNotFound,
  externalPlayersProviderUnavailable,
  invalidInput,
} from "../errors/index.ts";

export const MAX_SEARCH_RESULTS = 20;

export interface ExternalPlayerSearchParams {
  search?: string;
  position?: string;
  nationality?: string;
  league?: string;
  team?: string;
  season?: string;
  page?: number;
}

function providerUnavailable(provider: string) {
  return externalPlayersProviderUnavailable(provider);
}

function contains(haystack: string | undefined, needle: string): boolean {
  return Boolean(haystack && haystack.toLowerCase().includes(needle.toLowerCase()));
}

/** Post-filter helper: API-Football search only accepts a name, so
 * the remaining filters are applied to the normalized fields we
 * actually received. Filters we cannot evaluate are ignored rather
 * than fabricating matches. */
function matchesFilters(
  player: ExternalPlayerProfile & { statistics?: ExternalPlayerStatistics[] },
  query: ExternalPlayerSearchParams,
): boolean {
  if (query.position && !contains(player.position, query.position)) {
    return false;
  }
  if (query.nationality && !contains(player.nationality, query.nationality)) {
    return false;
  }
  if (query.team && !contains(player.currentTeamName, query.team)) {
    return false;
  }
  if (query.league || query.season) {
    const stats = player.statistics ?? [];
    const ok = stats.some((s) => {
      const leagueOk =
        !query.league || contains(s.competitionName, query.league);
      const seasonOk = !query.season || s.season === query.season;
      return leagueOk && seasonOk;
    });
    if (!ok) return false;
  }
  return true;
}

export class ExternalPlayerDataService {
  private readonly repo: ExternalPlayerDataRepository;
  private readonly provider: ApiFootballProvider;
  private readonly cacheTtlMs: number;

  constructor(
    private readonly db: SqlClient,
    provider?: ApiFootballProvider,
  ) {
    this.repo = new ExternalPlayerDataRepository(db);
    this.provider =
      provider ??
      new ApiFootballProvider({
        apiKey: env().API_FOOTBALL_API_KEY,
        baseUrl:
          integrationsConfig.apiFootball.baseUrl ||
          "https://v3.football.api-sports.io",
        cacheTtlSeconds: integrationsConfig.apiFootball.cacheTtlSeconds,
      });
    this.cacheTtlMs =
      (integrationsConfig.apiFootball.cacheTtlSeconds ?? 86_400) * 1000;
  }

  private requireProvider(): ApiFootballProvider {
    if (!this.provider.configured) {
      throw providerUnavailable(this.provider.provider);
    }
    return this.provider;
  }

  /** Mark which of these provider players this club already imported. */
  private async withImportState<T extends { providerPlayerId: string }>(
    clubId: string,
    players: T[],
  ): Promise<(T & { alreadyImported: boolean; importTargetId?: string })[]> {
    const out = [];
    for (const p of players) {
      const link = await this.repo.findLink(
        clubId,
        API_FOOTBALL_PROVIDER,
        p.providerPlayerId,
      );
      out.push({
        ...p,
        alreadyImported: Boolean(link),
        importTargetId: link?.target_id,
      });
    }
    return out;
  }

  async search(clubId: string, query: ExternalPlayerSearchParams) {
    const provider = this.requireProvider();
    const page = query.page ?? 1;
    const term = query.search?.trim();
    if (!term) {
      throw invalidInput("A search term is required");
    }

    const { players } = await provider.searchPlayers(term, page);
    // Provider returns up to 20 per page already; hard-cap regardless.
    const capped = players.slice(0, MAX_SEARCH_RESULTS);

    // Best-effort statistics enrichment for league/season filters:
    // only fetched when the caller actually filters on them, to keep
    // free-tier consumption low.
    let enriched: (ExternalPlayerProfile & {
      statistics?: ExternalPlayerStatistics[];
    })[] = capped;
    if (query.league || query.season) {
      enriched = [];
      for (const p of capped) {
        try {
          const stats = await provider.getPlayerStatistics(
            p.providerPlayerId,
          );
          enriched.push({ ...p, statistics: stats });
        } catch {
          enriched.push(p);
        }
      }
    }

    const filtered = enriched.filter((p) => matchesFilters(p, query));
    const withState = await this.withImportState(clubId, filtered);

    // Persist non-expired copies so repeat views survive restarts.
    const expiresAt = new Date(Date.now() + this.cacheTtlMs);
    for (const p of withState) {
      try {
        await this.repo.upsertCachedPlayer({
          clubId,
          provider: API_FOOTBALL_PROVIDER,
          providerPlayerId: p.providerPlayerId,
          searchKey: term.toLowerCase(),
          normalized: p as unknown as Record<string, unknown>,
          sourceAttribution: "API-Football v3 player search",
          expiresAt,
        });
      } catch {
        // Cache write failures must not break search.
      }
    }

    return {
      provider: API_FOOTBALL_PROVIDER,
      providerConfigured: true,
      results: withState,
      total: withState.length,
      page,
      pageSize: MAX_SEARCH_RESULTS,
    };
  }

  async getPlayer(clubId: string, providerPlayerId: string) {
    const cached = await this.repo.findCachedPlayer(
      clubId,
      API_FOOTBALL_PROVIDER,
      providerPlayerId,
    );
    let profile: ExternalPlayerProfile | null = null;

    if (cached) {
      profile = cached.normalized as unknown as ExternalPlayerProfile;
    } else {
      const provider = this.requireProvider();
      try {
        profile = await provider.getPlayer(providerPlayerId);
      } catch (error) {
        if (error instanceof IntegrationNotConfiguredError) {
          throw providerUnavailable(API_FOOTBALL_PROVIDER);
        }
        throw error;
      }
      if (!profile) throw externalPlayersNotFound(providerPlayerId);
      await this.repo.upsertCachedPlayer({
        clubId,
        provider: API_FOOTBALL_PROVIDER,
        providerPlayerId,
        normalized: profile as unknown as Record<string, unknown>,
        sourceAttribution: "API-Football v3 player profile",
        expiresAt: new Date(Date.now() + this.cacheTtlMs),
      });
    }

    const link = await this.repo.findLink(
      clubId,
      API_FOOTBALL_PROVIDER,
      providerPlayerId,
    );
    return {
      ...profile,
      provider: API_FOOTBALL_PROVIDER,
      providerPlayerId,
      alreadyImported: Boolean(link),
      importTargetId: link?.target_id,
    };
  }

  async getStatistics(
    clubId: string,
    providerPlayerId: string,
    filters: { league?: number; season?: number } = {},
  ): Promise<ExternalPlayerStatistics[]> {
    const cached = await this.repo.findStatisticsSnapshot(
      clubId,
      API_FOOTBALL_PROVIDER,
      providerPlayerId,
      filters.season !== undefined ? String(filters.season) : undefined,
      undefined,
    );

    // When the caller filters by league we cannot match on the
    // snapshot's competition text reliably, so only reuse the cache
    // for unfiltered or season-filtered reads.
    const useCache = filters.league === undefined && cached.length > 0;
    if (useCache) {
      return cached.map(toStatisticsSnapshot) as unknown as ExternalPlayerStatistics[];
    }

    const provider = this.requireProvider();
    let stats: ExternalPlayerStatistics[];
    try {
      stats = await provider.getPlayerStatistics(providerPlayerId, filters);
    } catch (error) {
      if (error instanceof IntegrationNotConfiguredError) {
        throw providerUnavailable(API_FOOTBALL_PROVIDER);
      }
      throw error;
    }

    const expiresAt = new Date(Date.now() + this.cacheTtlMs);
    for (const s of stats) {
      try {
        await this.repo.upsertStatisticsSnapshot({
          clubId,
          provider: API_FOOTBALL_PROVIDER,
          providerPlayerId,
          season: s.season,
          competition: s.competitionName,
          teamName: s.teamName,
          normalized: s as unknown as Record<string, unknown>,
          sourceAttribution: s.sourceAttribution,
          expiresAt,
        });
      } catch {
        // Snapshot persistence is best-effort.
      }
    }
    return stats;
  }

  /**
   * Idempotent import: returns the existing recruit target when the
   * provider player was already imported into this club; otherwise
   * creates a normal target and records the provider link.
   */
  async importExternal(
    clubId: string,
    actorId: string | undefined,
    input: { providerPlayerId: string; provider?: string },
    correlationId?: string,
  ) {
    const providerName = input.provider ?? API_FOOTBALL_PROVIDER;
    if (providerName !== API_FOOTBALL_PROVIDER) {
      throw invalidInput(`Unsupported external player provider: ${providerName}`);
    }

    const existing = await this.repo.findLink(
      clubId,
      providerName,
      input.providerPlayerId,
    );
    if (existing) {
      const link = toExternalPlayerLink(existing);
      const target = await new TargetsService(this.db).get(
        clubId,
        link.targetId,
      );
      return { target, link, alreadyImported: true };
    }

    const profile = await this.getPlayer(clubId, input.providerPlayerId);

    return withTransaction(this.db, async (tx) => {
      const repo = new ExternalPlayerDataRepository(tx);
      // Re-check inside the transaction to close the race between
      // two concurrent imports of the same player.
      const raced = await repo.findLink(
        clubId,
        providerName,
        input.providerPlayerId,
      );
      if (raced) {
        const link = toExternalPlayerLink(raced);
        const target = await new TargetsService(tx).get(
          clubId,
          link.targetId,
        );
        return { target, link, alreadyImported: true };
      }

      const target = await new TargetsService(tx).create(
        clubId,
        actorId,
        {
          title: profile.name ?? `External player ${input.providerPlayerId}`,
          position: profile.position,
          currentClub: profile.currentTeamName,
          providerRef: `${providerName}:${input.providerPlayerId}`,
          dateOfBirth: profile.birthDate,
          nationality: profile.nationality,
          heightCm: parseHeightCm(profile.height),
          currentLeague: undefined,
          profileUrl: profile.profileUrl,
        },
        correlationId,
      );

      const linkRow = await repo.createLink({
        clubId,
        provider: providerName,
        providerPlayerId: input.providerPlayerId,
        targetId: target.id,
        providerProfileUrl: profile.profileUrl,
        createdBy: actorId,
      });

      return {
        target,
        link: toExternalPlayerLink(linkRow),
        alreadyImported: false,
      };
    });
  }

  async providerStatus() {
    return {
      provider: this.provider.provider,
      configured: this.provider.configured,
    };
  }
}

function parseHeightCm(height: string | undefined): number | undefined {
  if (!height) return undefined;
  const cm = Number(height);
  if (Number.isFinite(cm) && cm >= 100 && cm <= 230) return Math.round(cm);
  return undefined;
}

export async function getExternalPlayerDataService(): Promise<ExternalPlayerDataService> {
  return new ExternalPlayerDataService(await getDatabaseClient());
}
