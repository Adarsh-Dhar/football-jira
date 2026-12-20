/**
 * Maps Metrica PlayBase event-tagging export rows into the normalized
 * research DTO consumed by the development importer. Player
 * references and video timecodes are preserved verbatim wherever the
 * export provides them; nothing is invented when a field is absent.
 */

import type { MetricaRow } from "./metrica-export.parser.ts";

export const METRICA_SOURCE = "metrica-playbase";

export interface ResearchTaggedEvent {
  source: typeof METRICA_SOURCE;
  /** Row identifier when the export supplies one. */
  eventId?: string | number;
  /** Match/fixture label from the export, when present. */
  matchRef?: string;
  /** Authorised video URL for the source recording, when exported. */
  videoUrl?: string;
  /** Video timecode in milliseconds on the source recording. */
  timestampMs?: number;
  /** Raw timecode string exactly as exported. */
  timecode?: string;
  /** Match period/half label, aligned with observation matchPeriod. */
  matchPeriod?: string;
  eventType?: string;
  playerId?: string | number;
  playerName?: string;
  jerseyNumber?: number;
  teamName?: string;
  notes?: string;
  tags: string[];
}

const FIELD_CANDIDATES = {
  eventId: ["id", "eventId", "event_id", "tagId", "tag_id", "rowId"],
  matchRef: ["match", "matchName", "match_name", "fixture", "fixtureName", "game", "session", "video"],
  videoUrl: [
    "videoUrl",
    "video_url",
    "externalUrl",
    "external_url",
    "sourceUrl",
    "source_url",
    "url",
    "link",
  ],
  timecode: [
    "timecode",
    "timestamp",
    "time",
    "clock",
    "matchTime",
    "match_time",
    "videoTime",
    "video_time",
    "timeStamp",
  ],
  period: ["period", "half", "matchPeriod", "match_period"],
  eventType: ["eventType", "event_type", "event", "tag", "type", "category", "action"],
  playerId: ["playerId", "player_id", "athleteId", "athlete_id", "personId"],
  playerName: ["playerName", "player_name", "athlete", "player", "name", "athleteName"],
  jerseyNumber: ["jersey", "jerseyNumber", "jersey_number", "shirt", "shirtNumber", "number"],
  teamName: ["team", "teamName", "team_name", "squad"],
  notes: ["notes", "note", "description", "comment", "comments"],
  tags: ["tags", "labels", "keywords"],
} as const;

function pickString(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
}

/** First non-empty string value among candidate keys (case-insensitive). */
function pickField(
  row: MetricaRow,
  candidates: readonly string[],
): string | undefined {
  const lower = new Map<string, unknown>();
  for (const [key, value] of Object.entries(row)) {
    lower.set(key.toLowerCase(), value);
  }
  for (const candidate of candidates) {
    const value = lower.get(candidate.toLowerCase());
    const str = pickString(value);
    if (str !== undefined) return str;
  }
  return undefined;
}

/**
 * Parse a timecode into milliseconds. Accepts:
 *   - plain numbers: seconds (values < 100000) or milliseconds
 *   - "MM:SS", "MM:SS.mmm", "H:MM:SS(.mmm)"
 * Returns undefined when unparseable.
 */
export function parseTimecodeMs(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  const numeric = Number(trimmed);
  if (Number.isFinite(numeric)) {
    // Heuristic: a full match is ~2h, so bare seconds stay well
    // under 60,000 while millisecond values for anything past the
    // first minute exceed it. Values >= 60,000 are treated as ms.
    return numeric >= 60_000 ? Math.round(numeric) : Math.round(numeric * 1000);
  }

  const match = /^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/.exec(trimmed);
  if (!match) return undefined;
  const hours = match[1] !== undefined ? Number(match[1]) : 0;
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  if (!Number.isFinite(minutes) || !Number.isFinite(seconds)) return undefined;
  return Math.round((hours * 3600 + minutes * 60 + seconds) * 1000);
}

function pickTags(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(pickString).filter((t): t is string => t !== undefined);
  }
  const str = pickString(value);
  if (!str) return [];
  return str
    .split(/[,;|]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function pickNumber(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Map one export row. Returns undefined only when the row carries no
 * usable signal at all (no event type, player or timecode).
 */
export function mapTaggedEvent(row: MetricaRow): ResearchTaggedEvent | undefined {
  if (row === null || typeof row !== "object") return undefined;

  const eventType = pickField(row, FIELD_CANDIDATES.eventType);
  const playerName = pickField(row, FIELD_CANDIDATES.playerName);
  const timecode = pickField(row, FIELD_CANDIDATES.timecode);
  const timestampMs = parseTimecodeMs(timecode);

  if (!eventType && !playerName && timestampMs === undefined) {
    return undefined;
  }

  const playerIdRaw = pickField(row, FIELD_CANDIDATES.playerId);
  const eventIdRaw = pickField(row, FIELD_CANDIDATES.eventId);
  const jerseyRaw = pickField(row, FIELD_CANDIDATES.jerseyNumber);

  const tags: string[] = [];
  const lower = new Map<string, unknown>();
  for (const [key, value] of Object.entries(row)) {
    lower.set(key.toLowerCase(), value);
  }
  for (const candidate of FIELD_CANDIDATES.tags) {
    tags.push(...pickTags(lower.get(candidate.toLowerCase())));
  }

  return {
    source: METRICA_SOURCE,
    eventId: eventIdRaw !== undefined && /^\d+$/.test(eventIdRaw)
      ? Number(eventIdRaw)
      : eventIdRaw,
    matchRef: pickField(row, FIELD_CANDIDATES.matchRef),
    videoUrl: pickField(row, FIELD_CANDIDATES.videoUrl),
    timestampMs,
    timecode,
    matchPeriod: pickField(row, FIELD_CANDIDATES.period),
    eventType,
    playerId: playerIdRaw !== undefined && /^\d+$/.test(playerIdRaw)
      ? Number(playerIdRaw)
      : playerIdRaw,
    playerName,
    jerseyNumber: pickNumber(jerseyRaw),
    teamName: pickField(row, FIELD_CANDIDATES.teamName),
    notes: pickField(row, FIELD_CANDIDATES.notes),
    tags: [...new Set(tags)],
  };
}

export interface ResearchExportSummary {
  source: typeof METRICA_SOURCE;
  exportFile?: string;
  eventCount: number;
  players: Array<{ playerId?: string | number; playerName?: string }>;
}

/** Per-export summary preserving distinct player references. */
export function summarizeExport(
  events: ResearchTaggedEvent[],
  exportFile?: string,
): ResearchExportSummary {
  const players = new Map<string, { playerId?: string | number; playerName?: string }>();
  for (const event of events) {
    if (!event.playerId && !event.playerName) continue;
    const key = `${event.playerId ?? ""}|${event.playerName ?? ""}`;
    players.set(key, { playerId: event.playerId, playerName: event.playerName });
  }
  return {
    source: METRICA_SOURCE,
    exportFile,
    eventCount: events.length,
    players: [...players.values()],
  };
}
