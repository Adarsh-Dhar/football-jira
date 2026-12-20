/**
 * StatsBomb Open Data file parser (development/research only).
 *
 * StatsBomb publishes free JSON dumps via the public
 * `statsbomb/open-data` repository. This module only READS local
 * files — it never fetches anything and is never a commercial
 * player-data provider.
 *
 * Official repository layout (the `data/` directory may be passed
 * directly, or its parent repository root):
 *
 *   <root>/data/competitions.json
 *   <root>/data/matches/<competition_id>/<season_id>.json
 *   <root>/data/events/<match_id>.json
 *   <root>/data/lineups/<match_id>.json
 *   <root>/data/three-sixty/<match_id>.json        (ignored)
 *
 * A legacy per-match directory layout is also accepted for
 * previously downloaded snapshots:
 *
 *   <root>/<competition_id>/matches/<match_id>/events.json
 *   <root>/<competition_id>/matches/<match_id>/lineups.json
 *   <root>/<competition_id>/matches.json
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
  id?: number | string;
  /** Event sequence index - NOT the match clock. Never use for time. */
  index?: number;
  period?: number;
  /** Match clock minute (1-based playing minute). */
  minute?: number;
  /** Seconds within the minute; may be fractional in some exports. */
  second?: number;
  /** Wall-clock style timecode, e.g. "12:34.567". */
  timestamp?: string;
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

/** One discovered match and the files that describe it. */
export interface DiscoveredMatch {
  matchId: number;
  eventsPath: string;
  lineupsPath: string;
}

/** Read and JSON-parse one file; returns undefined on any failure. */
export function readJsonFile(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return undefined;
  }
}

function isDir(path: string): boolean {
  return statSync(path, { throwIfNoEntry: false })?.isDirectory() ?? false;
}

/**
 * Resolve the directory that directly contains `events/`,
 * `lineups/` and `matches/`. Accepts either the repository root
 * (which contains `data/`) or the `data/` directory itself.
 */
export function resolveDataDir(root: string): string {
  if (!existsSync(root)) return root;
  const nested = join(root, "data");
  if (isDir(nested) && isDir(join(nested, "events"))) return nested;
  return root;
}

function pickName(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const name = record["name"];
    if (typeof name === "string" && name.trim()) return name.trim();
    // Official match rows nest the display name one level deeper.
    const display = record["home_team_name"] ?? record["away_team_name"];
    if (typeof display === "string" && display.trim()) return display.trim();
  }
  return undefined;
}

function pickId(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    // Official StatsBomb match files use competition_id/season_id;
    // older snapshots and simplified fixtures may use id.
    for (const key of ["id", "competition_id", "season_id", "competitionId", "seasonId"]) {
      const id = Number(record[key]);
      if (Number.isFinite(id)) return id;
    }
  }
  const flat = Number(value);
  return Number.isFinite(flat) ? flat : undefined;
}

function pickScore(value: unknown): number | undefined {
  // Scores can be null (unplayed fixtures) or non-numeric sentinels.
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** Parse a matches index file (official season file or legacy index). */
export function parseMatchesFile(path: string): StatsBombMatchRef[] {
  const parsed = readJsonFile(path);
  if (!Array.isArray(parsed)) return [];
  const out: StatsBombMatchRef[] = [];
  for (const m of parsed as Array<Record<string, unknown>>) {
    const matchId = pickId(m["match_id"]);
    if (matchId === undefined) continue;
    const stadium = m["stadium"];
    out.push({
      matchId,
      homeTeam:
        pickName(m["home_team"]) ??
        (typeof m["home_team_name"] === "string" ? m["home_team_name"] : ""),
      awayTeam:
        pickName(m["away_team"]) ??
        (typeof m["away_team_name"] === "string" ? m["away_team_name"] : ""),
      homeScore: pickScore(m["home_score"]),
      awayScore: pickScore(m["away_score"]),
      competitionId: pickId(m["competition"]),
      seasonId: pickId(m["season"]),
      matchDate: typeof m["match_date"] === "string" ? m["match_date"] : undefined,
      stadiumName:
        stadium !== null && typeof stadium === "object"
          ? (typeof (stadium as Record<string, unknown>)["name"] === "string"
              ? String((stadium as Record<string, unknown>)["name"])
              : undefined)
          : undefined,
    });
  }
  return out;
}

/** Parse a match events file into raw event records. */
export function parseEventsFile(path: string): StatsBombEvent[] {
  const parsed = readJsonFile(path);
  if (!Array.isArray(parsed)) return [];
  return parsed as StatsBombEvent[];
}

/** Parse a match lineups file into player references. */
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
 * Discover every match that has an events export.
 *
 * Official layout: `<data>/events/<match_id>.json` with the matching
 * `<data>/lineups/<match_id>.json` (lineups may legitimately be
 * absent - the path is still reported so callers can degrade).
 *
 * Legacy layout: `<data>/<competition>/matches/<match_id>/{events,lineups}.json`.
 */
export function discoverMatchDirs(root: string): DiscoveredMatch[] {
  const out: DiscoveredMatch[] = [];
  if (!existsSync(root)) return out;
  const dataDir = resolveDataDir(root);

  // Official flat layout first.
  const eventsDir = join(dataDir, "events");
  if (isDir(eventsDir)) {
    for (const file of readdirSync(eventsDir)) {
      if (!file.endsWith(".json")) continue;
      const matchId = Number(file.slice(0, -".json".length));
      if (!Number.isFinite(matchId)) continue;
      out.push({
        matchId,
        eventsPath: join(eventsDir, file),
        lineupsPath: join(dataDir, "lineups", file),
      });
    }
  }

  // Legacy per-match directory layout (skipped when the official
  // layout already produced results for the same ids is unnecessary -
  // paths never collide because they live in different trees).
  for (const comp of readdirSync(dataDir)) {
    const compDir = join(dataDir, comp);
    if (!isDir(compDir)) continue;
    const matchesDir = join(compDir, "matches");
    if (!isDir(matchesDir)) continue;
    for (const match of readdirSync(matchesDir)) {
      const matchDir = join(matchesDir, match);
      if (!isDir(matchDir)) continue;
      const matchId = Number(match);
      if (!Number.isFinite(matchId)) continue;
      const eventsPath = join(matchDir, "events.json");
      if (!existsSync(eventsPath)) continue;
      out.push({
        matchId,
        eventsPath,
        lineupsPath: join(matchDir, "lineups.json"),
      });
    }
  }

  // Deterministic ordering keeps importer output stable.
  return out.sort((a, b) => a.matchId - b.matchId);
}

/**
 * Build a matchId -> match metadata index by scanning every
 * matches JSON file in the data tree:
 *   - official: <data>/matches/<competition>/<season>.json
 *   - legacy:   <data>/<competition>/matches.json
 */
export function buildMatchIndex(root: string): Map<number, StatsBombMatchRef> {
  const index = new Map<number, StatsBombMatchRef>();
  const dataDir = resolveDataDir(root);
  if (!existsSync(dataDir)) return index;

  const candidates: string[] = [];
  const officialMatches = join(dataDir, "matches");
  if (isDir(officialMatches)) {
    for (const comp of readdirSync(officialMatches)) {
      const compDir = join(officialMatches, comp);
      if (!isDir(compDir)) continue;
      for (const file of readdirSync(compDir)) {
        if (file.endsWith(".json")) candidates.push(join(compDir, file));
      }
    }
  }
  // Legacy competition-level indexes.
  for (const comp of readdirSync(dataDir)) {
    const candidate = join(dataDir, comp, "matches.json");
    if (existsSync(candidate)) candidates.push(candidate);
  }

  for (const path of candidates) {
    for (const match of parseMatchesFile(path)) {
      index.set(match.matchId, match);
    }
  }
  return index;
}

/** Parse the competition-level competitions.json index. */
export function parseCompetitionsFile(root: string): Array<Record<string, unknown>> {
  const parsed = readJsonFile(join(resolveDataDir(root), "competitions.json"));
  return Array.isArray(parsed) ? (parsed as Array<Record<string, unknown>>) : [];
}
