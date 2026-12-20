/**
 * StatsBomb Open Data file parser (development/research only).
 *
 * StatsBomb publishes free JSON dumps of match events, lineups and
 * fixture lists. This module only READS local files — it never
 * fetches anything and is never a commercial player-data provider.
 *
 * Expected on-disk layout (StatsBomb Open Data):
 *
 *   <root>/competitions.json
 *   <root>/matches.json
 *   <root>/<competition_id>/matches.json
 *   <root>/<competition_id>/matches/<match_id>/events.json
 *   <root>/<competition_id>/matches/<match_id>/lineups.json
 *
 * Every parse function is defensive: unknown or missing fields are
 * preserved as `undefined`/empty rather than invented.
 */

import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

export interface StatsBombMatchRef {
  matchId: number;
  homeTeam: string;
  awayTeam: string;
  homeScore?: number;
  awayScore?: number;
  competitionId?: number;
  seasonId?: number;
  matchDate?: string;
  stadiumName?: string;
}

export interface StatsBombPlayerRef {
  playerId: number;
  playerName: string;
  jerseyNumber?: number;
  position?: { id?: number; name?: string };
  teamId?: number;
}

export interface StatsBombEvent {
  id?: number;
  index?: number;
  period?: number;
  type?: { id?: number; name?: string };
  team?: { id?: number; name?: string };
  player?: { id?: number; name?: string };
  relatedPlayer?: { id?: number; name?: string };
  location?: number[];
  pass?: Record<string, unknown>;
  shot?: Record<string, unknown>;
  carry?: Record<string, unknown>;
  duel?: Record<string, unknown>;
  possessionTeam?: { id?: number; name?: string };
  [key: string]: unknown;
}

/** Read and JSON-parse one file; returns undefined on any failure. */
export function readJsonFile(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return undefined;
  }
}

/** Parse the competition-level competitions.json index. */
export function parseCompetitionsFile(root: string): Array<Record<string, unknown>> {
  const parsed = readJsonFile(join(root, "competitions.json"));
  return Array.isArray(parsed) ? (parsed as Array<Record<string, unknown>>) : [];
}

/** Parse a matches.json index (competition root or top-level). */
export function parseMatchesFile(path: string): StatsBombMatchRef[] {
  const parsed = readJsonFile(path);
  if (!Array.isArray(parsed)) return [];
  const out: StatsBombMatchRef[] = [];
  for (const m of parsed as Array<Record<string, unknown>>) {
    const matchId = Number(m["match_id"]);
    if (!Number.isFinite(matchId)) continue;
    const homeScore = m["home_score"];
    const awayScore = m["away_score"];
    out.push({
      matchId,
      homeTeam: String(m["home_team_name"] ?? ""),
      awayTeam: String(m["away_team_name"] ?? ""),
      homeScore: typeof homeScore === "number" ? homeScore : undefined,
      awayScore: typeof awayScore === "number" ? awayScore : undefined,
      competitionId: Number(m["competition"]) || undefined,
      seasonId: Number(m["season"]) || undefined,
      matchDate: typeof m["match_date"] === "string" ? m["match_date"] : undefined,
      stadiumName: typeof m["stadium"] === "object" && m["stadium"] !== null
        ? String((m["stadium"] as Record<string, unknown>)["name"] ?? "") || undefined
        : undefined,
    });
  }
  return out;
}

/** Parse a match events.json file into raw event records. */
export function parseEventsFile(path: string): StatsBombEvent[] {
  const parsed = readJsonFile(path);
  if (!Array.isArray(parsed)) return [];
  return parsed as StatsBombEvent[];
}

/** Parse a match lineups.json file into player references. */
export function parseLineupsFile(path: string): StatsBombPlayerRef[] {
  const parsed = readJsonFile(path);
  if (!Array.isArray(parsed)) return [];
  const players: StatsBombPlayerRef[] = [];
  for (const team of parsed as Array<Record<string, unknown>>) {
    const lineup = team["lineup"];
    if (!Array.isArray(lineup)) continue;
    for (const entry of lineup as Array<Record<string, unknown>>) {
      const player = entry["player_name"];
      const playerId = Number(entry["player_id"]);
      if (!player || !Number.isFinite(playerId)) continue;
      players.push({
        playerId,
        playerName: String(player),
        jerseyNumber: typeof entry["jersey_number"] === "number" ? entry["jersey_number"] : undefined,
        position: typeof entry["position"] === "object" && entry["position"] !== null
          ? entry["position"] as StatsBombPlayerRef["position"]
          : undefined,
        teamId: Number(team["team_id"]) || undefined,
      });
    }
  }
  return players;
}

/**
 * Discover every match directory under the open-data root.
 * Returns [{ competitionDir, matchDir, matchId }].
 */
export function discoverMatchDirs(root: string): Array<{ matchDir: string; matchId: number }> {
  const out: Array<{ matchDir: string; matchId: number }> = [];
  if (!existsSync(root)) return out;
  for (const comp of readdirSync(root)) {
    const compDir = join(root, comp);
    if (!statSync(compDir, { throwIfNoEntry: false })?.isDirectory()) continue;
    const matchesDir = join(compDir, "matches");
    if (!existsSync(matchesDir)) continue;
    for (const match of readdirSync(matchesDir)) {
      const matchDir = join(matchesDir, match);
      if (!statSync(matchDir, { throwIfNoEntry: false })?.isDirectory()) continue;
      const matchId = Number(match);
      if (!Number.isFinite(matchId)) continue;
      out.push({ matchDir, matchId });
    }
  }
  return out;
}
