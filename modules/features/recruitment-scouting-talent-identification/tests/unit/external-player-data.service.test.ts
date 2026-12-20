import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ExternalPlayerDataService } from "../../services/external-player-data.service.ts";
import { ApiFootballProvider } from "../../integrations/api-football/api-football.provider.ts";
import type { ApiFootballProvider as ProviderType } from "../../integrations/api-football/api-football.provider.ts";
import type {
  ExternalPlayerProfile,
  ExternalPlayerStatistics,
} from "../../integrations/api-football/api-football.types.ts";
import { HttpError } from "../../errors/app-error.ts";
import { RECRUIT_ERROR_CODES } from "../../errors/index.ts";

const CLUB = "club-1";

function profile(id: string, name = "Test Player"): ExternalPlayerProfile {
  return {
    provider: "api-football",
    providerPlayerId: id,
    name,
    nationality: "English",
    position: "Attacker",
    currentTeamName: "North FC",
    profileUrl: `https://www.api-football.com/players/${id}`,
  };
}

function stats(id: string): ExternalPlayerStatistics {
  return {
    provider: "api-football",
    providerPlayerId: id,
    season: "2024",
    competitionName: "Premier League",
    appearances: 20,
    goals: 9,
    sourceAttribution: "API-Football v3 - Premier League",
    fetchedAt: new Date().toISOString(),
  };
}

/** Scripted provider - no network, fully deterministic. */
function stubProvider(overrides: Record<string, unknown> = {}) {
  const calls = { search: 0, getPlayer: 0, getStats: 0 };
  const provider = {
    provider: "api-football",
    configured: true,
    calls,
    async searchPlayers() {
      calls.search += 1;
      return {
        players: [profile("100"), profile("200", "Other Player")],
        page: 1,
        hasMore: false,
      };
    },
    async getPlayer(id: string) {
      calls.getPlayer += 1;
      return id === "100" ? profile("100") : null;
    },
    async getPlayerStatistics(id: string) {
      calls.getStats += 1;
      return [stats(id)];
    },
    ...overrides,
  };
  return provider as unknown as ProviderType & { calls: typeof calls };
}

describe("ExternalPlayerDataService", () => {
  it("reports a clear provider-unavailable state without credentials", async () => {
    const db = new FakeSqlClient();
    const service = new ExternalPlayerDataService(
      db,
      new ApiFootballProvider({}),
    );

    const status = await service.providerStatus();
    assert.equal(status.configured, false);

    await assert.rejects(
      () => service.search(CLUB, { search: "haaland" }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === RECRUIT_ERROR_CODES.EXTERNAL_PLAYERS_PROVIDER_UNAVAILABLE &&
        error.status === 503,
    );
  });

  it("searches, flags already-imported players and caches results", async () => {
    const db = new FakeSqlClient();
    const provider = stubProvider();
    const service = new ExternalPlayerDataService(db, provider);

    // Pretend player 100 was already imported.
    db.seed("recruit_targets", [
      {
        id: "target-9",
        club_id: CLUB,
        title: "Test Player",
        position: "Attacker",
        status: "discovered",
        squad_player_id: null,
      },
    ]);
    db.seed("recruit_external_player_links", [
      {
        id: "link-1",
        club_id: CLUB,
        provider: "api-football",
        provider_player_id: "100",
        target_id: "target-9",
      },
    ]);

    const result = await service.search(CLUB, { search: "test" });
    assert.equal(result.results.length, 2);
    const imported = result.results.find((p) => p.providerPlayerId === "100")!;
    const fresh = result.results.find((p) => p.providerPlayerId === "200")!;
    assert.equal(imported.alreadyImported, true);
    assert.equal(imported.importTargetId, "target-9");
    assert.equal(fresh.alreadyImported, false);

    // Search results were persisted to the club cache.
    assert.ok(
      db.tables.recruit_external_player_cache.some(
        (c) => c.club_id === CLUB && c.provider_player_id === "100",
      ),
    );
  });

  it("caps search results at 20 and requires a search term", async () => {
    const db = new FakeSqlClient();
    const many = Array.from({ length: 30 }, (_, i) =>
      profile(String(1000 + i), `Player ${i}`),
    );
    const provider = stubProvider({
      async searchPlayers() {
        return { players: many, page: 1, hasMore: true };
      },
    });
    const service = new ExternalPlayerDataService(db, provider);

    const result = await service.search(CLUB, { search: "player" });
    assert.equal(result.results.length, 20);

    await assert.rejects(
      () => service.search(CLUB, {}),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    );
  });

  it("serves cached profiles without hitting the provider again", async () => {
    const db = new FakeSqlClient();
    const provider = stubProvider();
    const service = new ExternalPlayerDataService(db, provider);

    const first = await service.getPlayer(CLUB, "100");
    assert.equal(first.name, "Test Player");
    assert.equal(provider.calls.getPlayer, 1);

    const second = await service.getPlayer(CLUB, "100");
    assert.equal(second.name, "Test Player");
    // Second read came from the DB cache - no extra provider call.
    assert.equal(provider.calls.getPlayer, 1);
  });

  it("imports an external player idempotently as a recruit target", async () => {
    const db = new FakeSqlClient();
    const provider = stubProvider();
    const service = new ExternalPlayerDataService(db, provider);

    const first = await service.importExternal(CLUB, "user-1", {
      providerPlayerId: "100",
    });
    assert.equal(first.alreadyImported, false);
    assert.equal(first.target.title, "Test Player");
    assert.equal(first.target.position, "Attacker");
    assert.equal(first.target.currentClub, "North FC");
    assert.equal(first.target.providerRef, "api-football:100");

    // Link row preserves provider identity and profile URL.
    const link = db.tables.recruit_external_player_links[0]!;
    assert.equal(link.provider, "api-football");
    assert.equal(link.provider_player_id, "100");
    assert.equal(link.target_id, first.target.id);

    // Second import returns the same target, no duplicate created.
    const targetsBefore = db.tables.recruit_targets.length;
    const second = await service.importExternal(CLUB, "user-1", {
      providerPlayerId: "100",
    });
    assert.equal(second.alreadyImported, true);
    assert.equal(second.target.id, first.target.id);
    assert.equal(db.tables.recruit_targets.length, targetsBefore);
    assert.equal(db.tables.recruit_external_player_links.length, 1);
  });

  it("rejects unsupported providers", async () => {
    const db = new FakeSqlClient();
    const service = new ExternalPlayerDataService(
      db,
      stubProvider(),
    );
    await assert.rejects(
      () =>
        service.importExternal(CLUB, "user-1", {
          providerPlayerId: "100",
          provider: "sportmonks",
        }),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    );
  });

  it("returns provider statistics and caches snapshots", async () => {
    const db = new FakeSqlClient();
    const provider = stubProvider();
    const service = new ExternalPlayerDataService(db, provider);

    const result = await service.getStatistics(CLUB, "100");
    assert.equal(result.length, 1);
    assert.equal(result[0]!.goals, 9);
    assert.equal(result[0]!.competitionName, "Premier League");
    assert.match(result[0]!.sourceAttribution, /API-Football/);

    assert.ok(
      db.tables.recruit_player_statistics_snapshots.some(
        (s) => s.provider_player_id === "100" && s.season === "2024",
      ),
    );

    // A second read for the same season+provider is served from cache.
    const again = await service.getStatistics(CLUB, "100");
    assert.equal(again.length, 1);
    assert.equal(provider.calls.getStats, 1);
  });
});
