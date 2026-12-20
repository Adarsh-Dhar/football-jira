import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { hasPermission } from "../../../shared/permissions/index.ts";
import {
  ScoutVideosRepository,
  toScoutVideo,
  toScoutVideoClip,
} from "../repositories/scout-videos.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  accessDenied,
  invalidInput,
  scoutVideosNotFound,
} from "../errors/index.ts";
import { createDomainEvent } from "../events/event.types.ts";
import { Permission } from "../policies/permissions.ts";
import { domainEventMeta, paginatedResult, videoUrlError } from "../utils/index.ts";
import type { ScoutingCaller } from "./scouting-assignments.service.ts";

export interface ScoutVideosListQuery {
  targetId?: string;
  assignmentId?: string;
  fixtureRef?: string;
  provider?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateScoutVideoInput {
  title: string;
  videoSource?: string;
  externalUrl: string;
  provider?: string;
  providerFileId?: string;
  targetId?: string;
  assignmentId?: string;
  fixtureRef?: string;
  opponent?: string;
  competition?: string;
  matchDate?: string;
  durationMs?: number;
}

export type UpdateScoutVideoInput = Partial<CreateScoutVideoInput>;

export interface CreateClipInput {
  videoId: string;
  targetId?: string;
  startMs: number;
  endMs: number;
  title: string;
  eventCategory?: string;
  description?: string;
}

export interface UpdateClipInput {
  targetId?: string | null;
  startMs?: number;
  endMs?: number;
  title?: string;
  eventCategory?: string | null;
  description?: string | null;
}

export interface ClipsListQuery {
  videoId?: string;
  targetId?: string;
  page?: number;
  pageSize?: number;
}

function canManageVideos(caller?: ScoutingCaller): boolean {
  if (!caller) return true;
  return hasPermission(
    caller.permissions ?? [],
    Permission.ScoutVideosManage,
  );
}

function assertVideoManager(caller?: ScoutingCaller) {
  if (!canManageVideos(caller)) {
    throw accessDenied(
      "Only administrators and head scouts can manage the video library",
    );
  }
}

/** All linked records must belong to the same club. */
async function assertClubLinks(
  db: SqlClient,
  clubId: string,
  links: {
    targetId?: string | null;
    assignmentId?: string | null;
    reportId?: string | null;
    videoId?: string | null;
  },
) {
  if (links.targetId) {
    const r = await db.query<{ id: string }>(
      `SELECT id FROM recruit_targets WHERE club_id = $1 AND id = $2`,
      [clubId, links.targetId],
    );
    if (!r.rows[0]) {
      throw invalidInput("The linked player does not belong to this club");
    }
  }
  if (links.assignmentId) {
    const r = await db.query<{ id: string }>(
      `SELECT id FROM recruit_scouting_assignments
       WHERE club_id = $1 AND id = $2`,
      [clubId, links.assignmentId],
    );
    if (!r.rows[0]) {
      throw invalidInput("The linked assignment does not belong to this club");
    }
  }
  if (links.reportId) {
    const r = await db.query<{ id: string }>(
      `SELECT id FROM recruit_scouting_reports
       WHERE club_id = $1 AND id = $2`,
      [clubId, links.reportId],
    );
    if (!r.rows[0]) {
      throw invalidInput("The linked report does not belong to this club");
    }
  }
  if (links.videoId) {
    const r = await db.query<{ id: string }>(
      `SELECT id FROM recruit_scout_video_assets
       WHERE club_id = $1 AND id = $2`,
      [clubId, links.videoId],
    );
    if (!r.rows[0]) {
      throw invalidInput("The linked video does not belong to this club");
    }
  }
}

function assertVideoUrl(url: string) {
  const error = videoUrlError(url);
  if (error) throw invalidInput(error);
}

export class ScoutVideosService {
  private readonly repo: ScoutVideosRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ScoutVideosRepository(db);
  }

  async list(clubId: string, query: ScoutVideosListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;
    const { rows, total } = await this.repo.list(clubId, {
      targetId: query.targetId,
      assignmentId: query.assignmentId,
      fixtureRef: query.fixtureRef,
      provider: query.provider,
      search: query.search,
      page,
      limit,
    });
    return paginatedResult(rows.map(toScoutVideo), total, page, limit);
  }

  async get(clubId: string, videoId: string) {
    const row = await this.repo.findById(clubId, videoId);
    if (!row) throw scoutVideosNotFound(videoId);
    const clips = await this.repo.listClips(clubId, {
      videoId,
      page: 1,
      limit: 100,
    });
    return {
      ...toScoutVideo(row),
      clips: clips.rows.map(toScoutVideoClip),
    };
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateScoutVideoInput,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    assertVideoManager(caller);
    assertVideoUrl(input.externalUrl);
    await assertClubLinks(this.db, clubId, {
      targetId: input.targetId,
      assignmentId: input.assignmentId,
    });

    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutVideosRepository(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        videoSource: input.videoSource ?? "external_link",
        externalUrl: input.externalUrl,
        provider: input.provider,
        providerFileId: input.providerFileId,
        targetId: input.targetId,
        assignmentId: input.assignmentId,
        fixtureRef: input.fixtureRef,
        opponent: input.opponent,
        competition: input.competition,
        matchDate: input.matchDate,
        durationMs: input.durationMs,
        createdBy: actorId,
      });
      await new EventOutboxWriter(tx).append(
        createDomainEvent(
          "recruit.scout_videos.created",
          toScoutVideo(row),
          domainEventMeta(clubId, actorId, "recruit_scout_video_assets", row.id, correlationId),
        ),
      );
      return row;
    });

    return toScoutVideo(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    videoId: string,
    fields: UpdateScoutVideoInput,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    assertVideoManager(caller);
    if (fields.externalUrl) assertVideoUrl(fields.externalUrl);
    await assertClubLinks(this.db, clubId, {
      targetId: fields.targetId,
      assignmentId: fields.assignmentId,
    });

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutVideosRepository(tx);
      const row = await repo.update(clubId, videoId, {
        title: fields.title,
        videoSource: fields.videoSource,
        externalUrl: fields.externalUrl,
        provider: fields.provider,
        providerFileId: fields.providerFileId,
        targetId: fields.targetId,
        assignmentId: fields.assignmentId,
        fixtureRef: fields.fixtureRef,
        opponent: fields.opponent,
        competition: fields.competition,
        matchDate: fields.matchDate,
        durationMs: fields.durationMs,
      });
      if (!row) throw scoutVideosNotFound(videoId);
      await new EventOutboxWriter(tx).append(
        createDomainEvent(
          "recruit.scout_videos.updated",
          { videoId, changes: Object.keys(fields) },
          domainEventMeta(clubId, actorId, "recruit_scout_video_assets", videoId, correlationId),
        ),
      );
      return row;
    });

    return toScoutVideo(updated);
  }

  async remove(
    clubId: string,
    actorId: string | undefined,
    videoId: string,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    assertVideoManager(caller);
    const removed = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutVideosRepository(tx);
      const ok = await repo.remove(clubId, videoId);
      if (!ok) throw scoutVideosNotFound(videoId);
      await new EventOutboxWriter(tx).append(
        createDomainEvent(
          "recruit.scout_videos.deleted",
          { videoId },
          domainEventMeta(clubId, actorId, "recruit_scout_video_assets", videoId, correlationId),
        ),
      );
      return ok;
    });
    return { deleted: removed };
  }

  // ---------------------------------------------------------- clips --

  async listClips(clubId: string, query: ClipsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;
    const { rows, total } = await this.repo.listClips(clubId, {
      videoId: query.videoId,
      targetId: query.targetId,
      page,
      limit,
    });
    return paginatedResult(rows.map(toScoutVideoClip), total, page, limit);
  }

  async createClip(
    clubId: string,
    actorId: string | undefined,
    input: CreateClipInput,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    assertVideoManager(caller);
    if (input.endMs <= input.startMs) {
      throw invalidInput("Clip end time must be greater than start time");
    }
    await assertClubLinks(this.db, clubId, {
      videoId: input.videoId,
      targetId: input.targetId,
    });

    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutVideosRepository(tx);
      const row = await repo.createClip({
        clubId,
        videoId: input.videoId,
        targetId: input.targetId,
        startMs: input.startMs,
        endMs: input.endMs,
        title: input.title,
        eventCategory: input.eventCategory,
        description: input.description,
        createdBy: actorId,
      });
      await new EventOutboxWriter(tx).append(
        createDomainEvent(
          "recruit.scout_video_clips.created",
          toScoutVideoClip(row),
          domainEventMeta(clubId, actorId, "recruit_scout_video_clips", row.id, correlationId),
        ),
      );
      return row;
    });

    return toScoutVideoClip(record);
  }

  async updateClip(
    clubId: string,
    actorId: string | undefined,
    clipId: string,
    fields: UpdateClipInput,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    assertVideoManager(caller);
    const existing = await this.repo.findClipById(clubId, clipId);
    if (!existing) throw scoutVideosNotFound(clipId);
    const startMs = fields.startMs ?? existing.start_ms;
    const endMs = fields.endMs ?? existing.end_ms;
    if (endMs <= startMs) {
      throw invalidInput("Clip end time must be greater than start time");
    }
    await assertClubLinks(this.db, clubId, { targetId: fields.targetId });

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutVideosRepository(tx);
      const row = await repo.updateClip(clubId, clipId, {
        targetId: fields.targetId,
        startMs: fields.startMs,
        endMs: fields.endMs,
        title: fields.title,
        eventCategory: fields.eventCategory,
        description: fields.description,
      });
      if (!row) throw scoutVideosNotFound(clipId);
      await new EventOutboxWriter(tx).append(
        createDomainEvent(
          "recruit.scout_video_clips.updated",
          { clipId, changes: Object.keys(fields) },
          domainEventMeta(clubId, actorId, "recruit_scout_video_clips", clipId, correlationId),
        ),
      );
      return row;
    });

    return toScoutVideoClip(updated);
  }

  async removeClip(
    clubId: string,
    actorId: string | undefined,
    clipId: string,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    assertVideoManager(caller);
    await withTransaction(this.db, async (tx) => {
      const repo = new ScoutVideosRepository(tx);
      const ok = await repo.removeClip(clubId, clipId);
      if (!ok) throw scoutVideosNotFound(clipId);
      await new EventOutboxWriter(tx).append(
        createDomainEvent(
          "recruit.scout_video_clips.deleted",
          { clipId },
          domainEventMeta(clubId, actorId, "recruit_scout_video_clips", clipId, correlationId),
        ),
      );
    });
    return { deleted: true };
  }
}

export async function getScoutVideosService(): Promise<ScoutVideosService> {
  return new ScoutVideosService(await getDatabaseClient());
}
