/**
 * Maps raw StatsBomb Open Data events into the internal research DTO
 * used by the development importer. This dataset is RESEARCH ONLY:
 * it is never a complete commercial player database and must not be
 * presented as licensed professional data.
 */

import type {
  StatsBombEvent,
  StatsBombMatchRef,
  StatsBombPlayerRef,
} from "./statsbomb-event.parser.ts";

export const STATSBOMB_SOURCE = "statsbomb-open-data";

export interface ResearchPlayerEvent {
  source: typeof STATSBOMB_SOURCE;
  matchId: number;
  eventId?: number | string;
  minute?: number;
  second?: number;
  /** Raw StatsBomb clock string, e.g. "12:34.567". */
  timestamp?: string;
  period?: number;
  eventType?: string;
  eventTypeId?: number;
  playerId?: number;
  playerName?: string;
  relatedPlayerId?: number;
  relatedPlayerName?: string;
  teamId?: number;
  teamName?: string;
  possessionTeamId?: number;
  locationX?: number;
  locationY?: number;
  outcome?: string;
  bodyPart?: string;
  underPressure?: boolean;
}

function pickString(v: unknown): string | undefined {
  return typeof v === "string" && v.length > 0 ? v : undefined;
}

/** StatsBomb codes many fields as { id, name } objects. */
function pickName(v: unknown): string | undefined {
  if (typeof v === "string") return v.length > 0 ? v : undefined;
  if (v !== null && typeof v === "object") {
    return pickString((v as Record<string, unknown>)["name"]);
  }
  return undefined;
}

function pickNumber(v: unknown): number | undefined {
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}

/**
 * StatsBomb `timestamp` values look like "MM:SS.mmm" (some exports
 * use "HH:MM:SS.mmm"). Parse into minute/second on the match clock.
 */
function parseTimestamp(
  value: string,
): { minute?: number; second?: number } {
  const match = /^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/.exec(value.trim());
  if (!match) return {};
  const hours = match[1] !== undefined ? Number(match[1]) : 0;
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  if (!Number.isFinite(minutes) || !Number.isFinite(seconds)) return {};
  return {
    minute: hours * 60 + minutes,
    second: seconds,
  };
}

/**
 * Resolve the match-clock time for an event.
 *
 * StatsBomb events carry real clock fields (`minute`, `second`,
 * `timestamp`). `index` is the event SEQUENCE number, not the match
 * clock, and is deliberately never used for time.
 */
export function eventTime(event: StatsBombEvent): {
  minute?: number;
  second?: number;
} {
  const minute = pickNumber(event.minute);
  const second = pickNumber(event.second);
  if (minute !== undefined || second !== undefined) {
    return { minute, second };
  }
  const timestamp = pickString(event.timestamp);
  if (timestamp) return parseTimestamp(timestamp);
  return {};
}

/** Map one raw event record; returns undefined when unusable. */
export function mapEvent(event: StatsBombEvent, matchId: number): ResearchPlayerEvent | undefined {
  if (event === null || typeof event !== "object") return undefined;
  const { minute, second } = eventTime(event);
  const location = Array.isArray(event.location) && event.location.length >= 2
    ? event.location as number[]
    : undefined;
  const shot = event.shot as Record<string, unknown> | undefined;
  const pass = event.pass as Record<string, unknown> | undefined;
  return {
    source: STATSBOMB_SOURCE,
    matchId,
    eventId: typeof event.id === "number" || typeof event.id === "string"
      ? event.id
      : undefined,
    minute,
    second,
    timestamp: pickString(event.timestamp),
    period: typeof event.period === "number" ? event.period : undefined,
    eventType: pickString(event.type?.name),
    eventTypeId: typeof event.type?.id === "number" ? event.type.id : undefined,
    playerId: typeof event.player?.id === "number" ? event.player.id : undefined,
    playerName: pickString(event.player?.name),
    relatedPlayerId: typeof event.relatedPlayer?.id === "number" ? event.relatedPlayer.id : undefined,
    relatedPlayerName: pickString(event.relatedPlayer?.name),
    teamId: typeof event.team?.id === "number" ? event.team.id : undefined,
    teamName: pickString(event.team?.name),
    possessionTeamId: typeof event.possessionTeam?.id === "number" ? event.possessionTeam.id : undefined,
    locationX: location?.[0],
    locationY: location?.[1],
    outcome: pickName(shot?.["outcome"]) ?? pickName(pass?.["outcome"]),
    bodyPart: pickName(shot?.["body_part"]) ?? pickName(pass?.["body_part"]),
    underPressure: typeof shot?.["under_pressure"] === "boolean"
      ? shot["under_pressure"] as boolean
      : typeof pass?.["under_pressure"] === "boolean"
        ? pass["under_pressure"] as boolean
        : undefined,
  };
}

export interface ResearchMatchSummary {
  source: typeof STATSBOMB_SOURCE;
  match: StatsBombMatchRef;
  players: StatsBombPlayerRef[];
  eventCount: number;
}

/** Build a per-match research summary preserving source references. */
export function summarizeMatch(
  match: StatsBombMatchRef,
  players: StatsBombPlayerRef[],
  eventCount: number,
): ResearchMatchSummary {
  return {
    source: STATSBOMB_SOURCE,
    match,
    players,
    eventCount,
  };
}
