import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { hasPermission } from "../../../shared/permissions/index.ts";
import {
  ScoutObservationsRepository,
  toScoutObservation,
} from "../repositories/scout-observations.repository.ts";
import {
  ScoutVideosRepository,
  toScoutVideo,
} from "../repositories/scout-videos.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  accessDenied,
  invalidInput,
  scoutObservationsNotFound,
  scoutVideosNotFound,
} from "../errors/index.ts";
import { createDomainEvent } from "../events/event.types.ts";
import { Permission } from "../policies/permissions.ts";
import { domainEventMeta, paginatedResult } from "../utils/index.ts";
import type { ScoutingCaller } from "./scouting-assignments.service.ts";

export interface ScoutObservationsListQuery {
  videoId?: string;
  targetId?: string;
  assignmentId?: string;
  authorId?: string;
  eventType?: string;
  assessment?: string;
  fromMs?: number;
  toMs?: number;
  page?: number;
  pageSize?: number;
}

export interface CreateObservationInput {
  videoId: string;
  targetId?: string;
  assignmentId?: string;
  reportId?: string;
  timestampMs: number;
  matchPeriod?: string;
  eventType: string;
  assessment?: string;
  notes?: string;
  tags?: string[];
  /** Provider identity for imported observations; set as a pair. */
  source?: string;
  sourceRef?: string;
}

export type UpdateObservationInput = Partial<
  Omit<CreateObservationInput, "source" | "sourceRef">
>;

function canManageObservations(caller?: ScoutingCaller): boolean {
  if (!caller) return true;
  return hasPermission(
    caller.permissions ?? [],
    Permission.ScoutObservationsManage,
  );
}

/** Department-wide read: managers and reviewers (head scout, admin,
 * recruitment director). Plain scouts see only their own rows. */
function canReviewObservations(caller?: ScoutingCaller): boolean {
  if (!caller) return true;
  const perms = caller.permissions ?? [];
  return (
    hasPermission(perms, Permission.ScoutObservationsManage) ||
    hasPermission(perms, Permission.ScoutObservationsReview)
  );
}

/**
 * Row visibility: managers (head scouts / admins) review the whole
 * department; everyone else sees only their own observations plus
 * observations attached to videos/players they can already read via
 * the report-visibility rules. For simplicity and safety, non
 * managers see their own rows plus rows with no author (legacy).
 */
function visibleToCaller(
  row: { author_id: string | null },
  caller?: ScoutingCaller,
): boolean {
  if (!caller || canReviewObservations(caller)) return true;
  if (row.author_id === null) return true;
  return caller.userId != null && row.author_id === caller.userId;
}

/** Scouts edit only their own observations; managers edit all. */
function assertCanWrite(
  row: { author_id: string | null },
  caller?: ScoutingCaller,
) {
  if (!caller) return;
  if (canManageObservations(caller)) return;
  if (caller.userId == null || row.author_id !== caller.userId) {
    throw accessDenied("You can only edit your own observations");
  }
}

/** All linked records must belong to the same club. */
async function assertClubLinks(
  db: SqlClient,
  clubId: string,
  links: {
    videoId?: string | null;
    targetId?: string | null;
    assignmentId?: string | null;
    reportId?: string | null;
  },
) {
  const checks: [string | null | undefined, string, string][] = [
    [links.videoId, "recruit_scout_video_assets", "video"],
    [links.targetId, "recruit_targets", "player"],
    [links.assignmentId, "recruit_scouting_assignments", "assignment"],
    [links.reportId, "recruit_scouting_reports", "report"],
  ];
  for (const [id, table, label] of checks) {
    if (!id) continue;
    const r = await db.query<{ id: string }>(
      `SELECT id FROM ${table} WHERE club_id = $1 AND id = $2`,
      [clubId, id],
    );
    if (!r.rows[0]) {
      throw invalidInput(`The linked ${label} does not belong to this club`);
    }
  }
}

export class ScoutObservationsService {
  private readonly repo: ScoutObservationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ScoutObservationsRepository(db);
  }

  async list(
    clubId: string,
    query: ScoutObservationsListQuery,
    caller?: ScoutingCaller,
  ) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 50;

    // Non-managers are scoped to their own observations server-side.
    let authorId = query.authorId;
    if (caller && !canReviewObservations(caller)) {
      if (authorId && authorId !== caller.userId) {
        // Asking for someone else's observations as a scout: return
        // nothing rather than leaking.
        return paginatedResult([], 0, page, limit);
      }
      authorId = caller.userId ?? "";
    }

    const { rows, total } = await this.repo.list(clubId, {
      videoId: query.videoId,
      targetId: query.targetId,
      assignmentId: query.assignmentId,
      authorId,
      eventType: query.eventType,
      assessment: query.assessment,
      fromMs: query.fromMs,
      toMs: query.toMs,
      page,
      limit,
    });
    return paginatedResult(
      rows.filter((r) => visibleToCaller(r, caller)).map(toScoutObservation),
      total,
      page,
      limit,
    );
  }

  async get(
    clubId: string,
    observationId: string,
    caller?: ScoutingCaller,
  ) {
    const row = await this.repo.findById(clubId, observationId);
    if (!row || !visibleToCaller(row, caller)) {
      throw scoutObservationsNotFound(observationId);
    }
    return toScoutObservation(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateObservationInput,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    if (!canManageObservations(caller) && !caller?.userId) {
      throw accessDenied("A signed-in scout is required to record observations");
    }
    if ((input.source === undefined) !== (input.sourceRef === undefined)) {
      throw invalidInput("source and sourceRef must be provided together");
    }
    await assertClubLinks(this.db, clubId, {
      videoId: input.videoId,
      targetId: input.targetId,
      assignmentId: input.assignmentId,
      reportId: input.reportId,
    });

    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutObservationsRepository(tx);
      const row = await repo.create({
        clubId,
        videoId: input.videoId,
        targetId: input.targetId,
        assignmentId: input.assignmentId,
        reportId: input.reportId,
        // The author is always the verified caller.
        authorId: actorId,
        timestampMs: input.timestampMs,
        matchPeriod: input.matchPeriod,
        eventType: input.eventType,
        assessment: input.assessment ?? "neutral",
        notes: input.notes,
        tags: input.tags ?? [],
        source: input.source,
        sourceRef: input.sourceRef,
      });
      await new EventOutboxWriter(tx).append(
        createDomainEvent(
          "recruit.scout_observations.created",
          toScoutObservation(row),
          domainEventMeta(clubId, actorId, "recruit_scout_video_observations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toScoutObservation(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    observationId: string,
    fields: UpdateObservationInput,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    const existing = await this.repo.findById(clubId, observationId);
    if (!existing || !visibleToCaller(existing, caller)) {
      throw scoutObservationsNotFound(observationId);
    }
    assertCanWrite(existing, caller);
    await assertClubLinks(this.db, clubId, {
      videoId: fields.videoId,
      targetId: fields.targetId,
      assignmentId: fields.assignmentId,
      reportId: fields.reportId,
    });

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutObservationsRepository(tx);
      const row = await repo.update(clubId, observationId, {
        videoId: fields.videoId,
        targetId: fields.targetId,
        assignmentId: fields.assignmentId,
        reportId: fields.reportId,
        timestampMs: fields.timestampMs,
        matchPeriod: fields.matchPeriod,
        eventType: fields.eventType,
        assessment: fields.assessment,
        notes: fields.notes,
        tags: fields.tags,
      });
      if (!row) throw scoutObservationsNotFound(observationId);
      await new EventOutboxWriter(tx).append(
        createDomainEvent(
          "recruit.scout_observations.updated",
          { observationId, changes: Object.keys(fields) },
          domainEventMeta(clubId, actorId, "recruit_scout_video_observations", observationId, correlationId),
        ),
      );
      return row;
    });

    return toScoutObservation(updated);
  }

  async remove(
    clubId: string,
    actorId: string | undefined,
    observationId: string,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    const existing = await this.repo.findById(clubId, observationId);
    if (!existing || !visibleToCaller(existing, caller)) {
      throw scoutObservationsNotFound(observationId);
    }
    assertCanWrite(existing, caller);

    await withTransaction(this.db, async (tx) => {
      const repo = new ScoutObservationsRepository(tx);
      const ok = await repo.remove(clubId, observationId);
      if (!ok) throw scoutObservationsNotFound(observationId);
      await new EventOutboxWriter(tx).append(
        createDomainEvent(
          "recruit.scout_observations.deleted",
          { observationId },
          domainEventMeta(clubId, actorId, "recruit_scout_video_observations", observationId, correlationId),
        ),
      );
    });
    return { deleted: true };
  }

  /** Observations for one video (chronological timeline). */
  async listForVideo(
    clubId: string,
    videoId: string,
    caller?: ScoutingCaller,
  ) {
    const video = await new ScoutVideosRepository(this.db).findById(
      clubId,
      videoId,
    );
    if (!video) {
      throw scoutVideosNotFound(videoId);
    }
    const { rows } = await this.repo.list(clubId, {
      videoId,
      page: 1,
      limit: 500,
    });
    return {
      videoId,
      observations: rows
        .filter((r) => visibleToCaller(r, caller))
        .map(toScoutObservation),
    };
  }

  /** All videos + observations attached to one recruit target. */
  async listForTarget(
    clubId: string,
    targetId: string,
    caller?: ScoutingCaller,
  ) {
    const videos = await new ScoutVideosRepository(this.db).list(clubId, {
      targetId,
      page: 1,
      limit: 100,
    });
    const { rows: observations } = await this.repo.list(clubId, {
      targetId,
      page: 1,
      limit: 500,
    });
    return {
      videos: videos.rows.map(toScoutVideo),
      observations: observations
        .filter((r) => visibleToCaller(r, caller))
        .map(toScoutObservation),
    };
  }
}

export async function getScoutObservationsService(): Promise<ScoutObservationsService> {
  return new ScoutObservationsService(await getDatabaseClient());
}
