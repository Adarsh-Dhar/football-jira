import { createHash } from "node:crypto";

import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  METRICA_SOURCE,
  type ResearchTaggedEvent,
} from "../integrations/metrica-playbase/metrica-export.mapper.ts";
import { invalidInput, scoutVideosNotFound } from "../errors/index.ts";
import { ScoutObservationsRepository } from "../repositories/scout-observations.repository.ts";
import { ScoutVideosRepository } from "../repositories/scout-videos.repository.ts";
import { ScoutObservationsService } from "./scout-observations.service.ts";
import { ScoutVideosService } from "./scout-videos.service.ts";

export interface MetricaImportVideoInput {
  videoId?: string;
  externalUrl?: string;
  title?: string;
  providerFileId?: string;
  fixtureRef?: string;
  opponent?: string;
  competition?: string;
  matchDate?: string;
  durationMs?: number;
}

export interface MetricaImportInput {
  clubId: string;
  actorId?: string;
  events: ResearchTaggedEvent[];
  exportName?: string;
  video: MetricaImportVideoInput;
  correlationId?: string;
}

export interface MetricaImportIssue {
  index: number;
  reason: string;
  eventId?: string | number;
  playerName?: string;
  sourceRef?: string;
}

export interface MetricaImportResult {
  videoId?: string;
  videoCreated: boolean;
  totalEvents: number;
  imported: number;
  duplicates: number;
  skipped: number;
  failed: number;
  unmatchedPlayers: string[];
  ambiguousPlayers: string[];
  issues: MetricaImportIssue[];
}

interface TargetIndexRow {
  id: string;
  title: string | null;
  provider_ref: string | null;
  squad_player_id: string | null;
}

interface ExternalLinkRow {
  provider_player_id: string;
  target_id: string;
}

interface SquadPlayerRow {
  id: string;
  full_name: string | null;
  squad_number: number | null;
}

interface PlayerIndex {
  targetsById: Map<string, TargetIndexRow>;
  targetsByProviderRef: Map<string, string>;
  targetsByName: Map<string, Set<string>>;
  targetsBySquadPlayer: Map<string, string>;
  squadPlayersByName: Map<string, Set<string>>;
  externalLinks: Map<string, string>;
}

function normalizeName(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const normalized = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  return normalized || undefined;
}

function addToMapSet<K, V>(map: Map<K, Set<V>>, key: K, value: V): void {
  const set = map.get(key) ?? new Set<V>();
  set.add(value);
  map.set(key, set);
}

function canonicalEvent(event: ResearchTaggedEvent): string {
  return JSON.stringify({
    matchRef: event.matchRef,
    videoUrl: event.videoUrl,
    timestampMs: event.timestampMs,
    timecode: event.timecode,
    matchPeriod: event.matchPeriod,
    eventType: event.eventType,
    playerId: event.playerId === undefined ? undefined : String(event.playerId),
    playerName: event.playerName,
    jerseyNumber: event.jerseyNumber,
    teamName: event.teamName,
    notes: event.notes,
    tags: event.tags,
  });
}

/**
 * Stable provider refs for idempotent imports. Rows with a source id
 * use it directly; rows without one get a content hash plus an
 * occurrence suffix so two identical legitimate rows remain distinct
 * while reruns still dedupe.
 */
function sourceRefs(events: ResearchTaggedEvent[]): string[] {
  const counts = new Map<string, number>();
  return events.map((event) => {
    const base =
      event.eventId !== undefined
        ? `event:${String(event.eventId)}`
        : `content:${createHash("sha256").update(canonicalEvent(event)).digest("hex")}`;
    const occurrence = (counts.get(base) ?? 0) + 1;
    counts.set(base, occurrence);
    return occurrence === 1 ? base : `${base}#${occurrence}`;
  });
}

function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === "23505";
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function eventTypeFor(event: ResearchTaggedEvent): string | undefined {
  const value = event.eventType ?? event.tags[0];
  return value?.trim() || undefined;
}

export class MetricaImportService {
  private readonly observations: ScoutObservationsService;
  private readonly videos: ScoutVideosService;
  private readonly observationRepo: ScoutObservationsRepository;
  private readonly videoRepo: ScoutVideosRepository;

  constructor(private readonly db: SqlClient) {
    this.observations = new ScoutObservationsService(db);
    this.videos = new ScoutVideosService(db);
    this.observationRepo = new ScoutObservationsRepository(db);
    this.videoRepo = new ScoutVideosRepository(db);
  }

  private async loadPlayerIndex(clubId: string): Promise<PlayerIndex> {
    const [targets, links, squadPlayers] = await Promise.all([
      this.db.query<TargetIndexRow>(
        `SELECT id, title, provider_ref, squad_player_id
         FROM recruit_targets
         WHERE club_id = $1`,
        [clubId],
      ),
      this.db.query<ExternalLinkRow>(
        `SELECT provider_player_id, target_id
         FROM recruit_external_player_links
         WHERE club_id = $1 AND provider = $2`,
        [clubId, METRICA_SOURCE],
      ),
      this.db.query<SquadPlayerRow>(
        `SELECT id, full_name, squad_number
         FROM squad_players
         WHERE club_id = $1`,
        [clubId],
      ),
    ]);

    const targetsById = new Map(targets.rows.map((row) => [row.id, row]));
    const targetsByProviderRef = new Map<string, string>();
    const targetsByName = new Map<string, Set<string>>();
    const targetsBySquadPlayer = new Map<string, string>();

    for (const target of targets.rows) {
      const providerRef = target.provider_ref?.trim().toLowerCase();
      if (providerRef) targetsByProviderRef.set(providerRef, target.id);
      const name = normalizeName(target.title ?? undefined);
      if (name) addToMapSet(targetsByName, name, target.id);
      if (target.squad_player_id) {
        targetsBySquadPlayer.set(target.squad_player_id, target.id);
      }
    }

    const externalLinks = new Map<string, string>();
    for (const link of links.rows) {
      if (targetsById.has(link.target_id)) {
        externalLinks.set(link.provider_player_id, link.target_id);
      }
    }

    const squadPlayersByName = new Map<string, Set<string>>();
    for (const player of squadPlayers.rows) {
      const name = normalizeName(player.full_name ?? undefined);
      if (name) addToMapSet(squadPlayersByName, name, player.id);
    }

    return {
      targetsById,
      targetsByProviderRef,
      targetsByName,
      targetsBySquadPlayer,
      squadPlayersByName,
      externalLinks,
    };
  }

  private matchPlayer(
    event: ResearchTaggedEvent,
    players: PlayerIndex,
  ): { targetId?: string; ambiguous: boolean } {
    const playerId =
      event.playerId === undefined ? undefined : String(event.playerId);
    const playerName = normalizeName(event.playerName);

    if (playerId !== undefined) {
      const playerIdKey = playerId.toLowerCase();
      const providerRefs = [
        `${METRICA_SOURCE}:${playerIdKey}`,
        playerIdKey,
      ];
      for (const ref of providerRefs) {
        const targetId = players.targetsByProviderRef.get(ref);
        if (targetId) return { targetId, ambiguous: false };
      }
      const linkedTargetId = players.externalLinks.get(playerId);
      if (linkedTargetId) return { targetId: linkedTargetId, ambiguous: false };
    }

    if (playerName) {
      const namedTargets = players.targetsByName.get(playerName);
      if (namedTargets?.size === 1) {
        return { targetId: [...namedTargets][0], ambiguous: false };
      }
      if ((namedTargets?.size ?? 0) > 1) {
        return { ambiguous: true };
      }

      const squadIds = players.squadPlayersByName.get(playerName);
      if (squadIds?.size === 1) {
        const targetId = players.targetsBySquadPlayer.get([...squadIds][0]!);
        if (targetId) return { targetId, ambiguous: false };
      }
      if ((squadIds?.size ?? 0) > 1) {
        return { ambiguous: true };
      }
    }

    return { ambiguous: false };
  }

  private async resolveVideo(
    input: MetricaImportInput,
  ): Promise<{ videoId: string; created: boolean }> {
    const { clubId, actorId, video, exportName, correlationId } = input;

    if (video.videoId) {
      const existing = await this.videoRepo.findById(clubId, video.videoId);
      if (!existing) throw scoutVideosNotFound(video.videoId);
      return { videoId: existing.id, created: false };
    }

    if (!video.externalUrl) {
      throw invalidInput(
        "Metrica import requires --video-id or --video-url for the SCOUT DESK video asset",
      );
    }

    const existing = await this.videoRepo.findByExternalUrl(
      clubId,
      video.externalUrl,
    );
    if (existing) return { videoId: existing.id, created: false };

    const fixtureRef =
      video.fixtureRef ??
      input.events.find((event) => event.matchRef)?.matchRef;
    const created = await this.videos.create(
      clubId,
      actorId,
      {
        title:
          video.title ??
          exportName ??
          fixtureRef ??
          "Metrica PlayBase import",
        videoSource: "external_link",
        externalUrl: video.externalUrl,
        provider: METRICA_SOURCE,
        providerFileId: video.providerFileId ?? exportName,
        fixtureRef,
        opponent: video.opponent,
        competition: video.competition,
        matchDate: video.matchDate,
        durationMs: video.durationMs,
      },
      correlationId,
      undefined,
    );
    return { videoId: created.id, created: true };
  }

  /**
   * Import normalized Metrica rows as SCOUT DESK video observations.
   * Player references are matched to recruit targets when possible;
   * unmatched rows are still imported without a target and reported.
   */
  async import(input: MetricaImportInput): Promise<MetricaImportResult> {
    if (input.events.length === 0) {
      throw invalidInput("No Metrica events were provided");
    }

    const video = await this.resolveVideo(input);
    const players = await this.loadPlayerIndex(input.clubId);
    const refs = sourceRefs(input.events);
    const result: MetricaImportResult = {
      videoId: video.videoId,
      videoCreated: video.created,
      totalEvents: input.events.length,
      imported: 0,
      duplicates: 0,
      skipped: 0,
      failed: 0,
      unmatchedPlayers: [],
      ambiguousPlayers: [],
      issues: [],
    };
    const unmatched = new Set<string>();
    const ambiguous = new Set<string>();

    for (const [index, event] of input.events.entries()) {
      const sourceRef = refs[index]!;
      const eventId = event.eventId;
      const playerLabel = event.playerName ?? event.playerId;
      const issue = (reason: string) => {
        result.issues.push({
          index,
          reason,
          eventId,
          playerName: event.playerName,
          sourceRef,
        });
      };

      if (
        event.timestampMs === undefined ||
        !Number.isFinite(event.timestampMs) ||
        event.timestampMs < 0
      ) {
        result.skipped += 1;
        issue("Missing or invalid video timestamp");
        continue;
      }

      const eventType = eventTypeFor(event);
      if (!eventType) {
        result.skipped += 1;
        issue("Missing event type and tags");
        continue;
      }

      if (
        await this.observationRepo.existsBySource(
          input.clubId,
          video.videoId,
          METRICA_SOURCE,
          sourceRef,
        )
      ) {
        result.duplicates += 1;
        continue;
      }

      const match = this.matchPlayer(event, players);
      if (match.ambiguous && playerLabel !== undefined) {
        ambiguous.add(String(playerLabel));
      } else if (!match.targetId && playerLabel !== undefined) {
        unmatched.add(String(playerLabel));
      }

      try {
        await this.observations.create(
          input.clubId,
          input.actorId,
          {
            videoId: video.videoId,
            targetId: match.targetId,
            timestampMs: Math.round(event.timestampMs),
            matchPeriod: event.matchPeriod,
            eventType,
            notes: event.notes,
            tags: event.tags,
            source: METRICA_SOURCE,
            sourceRef,
          },
          input.correlationId,
          undefined,
        );
        result.imported += 1;
      } catch (error) {
        if (isUniqueViolation(error)) {
          result.duplicates += 1;
        } else {
          result.failed += 1;
          issue(errorMessage(error));
        }
      }
    }

    result.unmatchedPlayers = [...unmatched].sort();
    result.ambiguousPlayers = [...ambiguous].sort();
    return result;
  }
}
