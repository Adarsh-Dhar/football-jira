import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  API_FOOTBALL_PROVIDER,
  firstProfileFromSearch,
  mapPlayerEntry,
  mapStatisticsEntry,
} from "../../integrations/api-football/api-football.mapper.ts";
import type {
  ApiFootballPlayerEntryRaw,
  ApiFootballStatisticsEntryRaw,
} from "../../integrations/api-football/api-football.types.ts";

function playerEntry(overrides: Partial<ApiFootballPlayerEntryRaw> = {}): ApiFootballPlayerEntryRaw {
  return {
    player: {
      id: 276,
      name: "Erling Haaland",
      firstname: "Erling",
      lastname: "Haaland",
      age: 25,
      nationality: "Norway",
      height: "195 cm",
      weight: "88 kg",
      injured: false,
      photo: "https://media.api-sports.io/players/276.png",
    },
    statistics: [
      {
        team: { id: 50, name: "Manchester City" },
        league: { id: 39, name: "Premier League", season: 2024 },
        games: { position: "Attacker", appearences: 30, lineups: 28, minutes: 2500 },
      },
    ],
    ...overrides,
  } as ApiFootballPlayerEntryRaw;
}

describe("api-football mapper", () => {
  it("normalizes a search entry into an external profile", () => {
    const [profile] = firstProfileFromSearch([playerEntry()]);
    assert.ok(profile);
    assert.equal(profile!.provider, API_FOOTBALL_PROVIDER);
    assert.equal(profile!.providerPlayerId, "276");
    assert.equal(profile!.name, "Erling Haaland");
    assert.equal(profile!.nationality, "Norway");
    assert.equal(profile!.position, "Attacker");
    assert.equal(profile!.currentTeamName, "Manchester City");
    assert.match(profile!.profileUrl, /api-football\.com\/players\/276/);
  });

  it("drops entries without a provider player id", () => {
    const entry = playerEntry();
    entry.player = { ...entry.player, id: undefined } as never;
    assert.equal(firstProfileFromSearch([entry]).length, 0);
    assert.equal(mapPlayerEntry(entry), null);
  });

  it("handles missing provider fields without inventing data", () => {
    const entry = playerEntry({
      player: { id: 1, name: "Partial Player" },
      statistics: [],
    });
    const profile = mapPlayerEntry(entry);
    assert.ok(profile);
    assert.equal(profile!.nationality, undefined);
    assert.equal(profile!.age, undefined);
    assert.equal(profile!.position, undefined);
    assert.equal(profile!.currentTeamName, undefined);
  });

  it("ignores the placeholder birth date", () => {
    const entry = playerEntry();
    entry.player = {
      ...entry.player,
      birth: { date: "0000-00-00", place: "Leeds", country: "England" },
    } as never;
    const profile = mapPlayerEntry(entry);
    assert.equal(profile!.birthDate, undefined);
    assert.equal(profile!.birthPlace, "Leeds");
  });

  it("maps season statistics with attribution and no invented metrics", () => {
    const fetchedAt = new Date("2026-01-15T00:00:00Z");
    const entry: ApiFootballStatisticsEntryRaw = {
      player: { id: 276, name: "Erling Haaland" },
      team: { id: 50, name: "Manchester City" },
      league: { id: 39, name: "Premier League", season: 2024 },
      statistics: [
        {
          games: { position: "Attacker", appearences: 30, lineups: 28, minutes: 2500 },
          goals: { total: 22, assists: 3, conceded: 0, saves: null },
          shots: { total: 80, on: 45 },
          passes: { total: 400, key: 12, accuracy: "78%" },
          tackles: { total: 10, interceptions: 4, blocks: 2 },
          duels: { won: 90, total: 150 },
          dribbles: { attempts: 40, success: 22 },
        },
      ],
    } as ApiFootballStatisticsEntryRaw;

    const stats = mapStatisticsEntry(entry, fetchedAt);
    assert.equal(stats.length, 1);
    const s = stats[0]!;
    assert.equal(s.providerPlayerId, "276");
    assert.equal(s.competitionName, "Premier League");
    assert.equal(s.season, "2024");
    assert.equal(s.appearances, 30);
    assert.equal(s.goals, 22);
    assert.equal(s.assists, 3);
    assert.equal(s.shots, 80);
    // "78%" is not a plain number -> must not be coerced into a wrong value.
    assert.equal(s.passAccuracy, undefined);
    // Fields the provider did not send stay undefined.
    assert.equal(s.foulsCommitted, undefined);
    assert.equal(s.keyPasses, 12);
    assert.equal(s.saves, undefined);
    assert.match(s.sourceAttribution!, /Premier League/);
    assert.equal(s.fetchedAt, fetchedAt.toISOString());
  });

  it("maps extended provider metrics without inventing xG", () => {
    const fetchedAt = new Date("2026-01-15T00:00:00Z");
    const entry: ApiFootballStatisticsEntryRaw = {
      player: { id: 1, name: "Test Player" },
      statistics: [
        {
          games: { position: "Midfielder", appearences: 20, lineups: 18, minutes: 1600, rating: "7.1" },
          substitutes: { in: 2, out: 3, bench: 5 },
          fouls: { drawn: 14, committed: 9 },
          cards: { yellow: 2, yellowred: 1, red: 0 },
          penalty: { won: 3, commited: 1, scored: 2, missed: 0, saved: null },
        },
      ],
    } as ApiFootballStatisticsEntryRaw;

    const [s] = mapStatisticsEntry(entry, fetchedAt);
    assert.ok(s);
    assert.equal(s!.substitutesIn, 2);
    assert.equal(s!.substitutesOut, 3);
    assert.equal(s!.bench, 5);
    assert.equal(s!.foulsDrawn, 14);
    assert.equal(s!.penaltyWon, 3);
    assert.equal(s!.penaltyCommitted, 1);
    assert.equal(s!.penaltyScored, 2);
    assert.equal(s!.yellowRedCards, 1);
    assert.equal(s!.penaltySaved, undefined);
    // xG is not part of the API-Football v3 payload and must never
    // appear as a mapped field.
    assert.equal((s as Record<string, unknown>)["xg"], undefined);
    assert.equal((s as Record<string, unknown>)["expectedGoals"], undefined);
  });

  it("returns no statistics for entries without a player id", () => {
    const entry = {
      player: {},
      statistics: [{}],
    } as unknown as ApiFootballStatisticsEntryRaw;
    assert.deepEqual(mapStatisticsEntry(entry, new Date()), []);
  });
});
