import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  VideoSessionRepository,
  toVideoSession,
} from "../repositories/video-session.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  videoSessionNotFound,
  videoSessionInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createVideoSessionEvent } from "../events/index.ts";
import {
  VIDEO_SESSION_STATUSES,
  VIDEO_SESSION_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface VideoSessionListQuery {
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateVideoSessionInput {
  title: string;
  scheduledAt?: string;
  audience?: string;
}

export interface UpdateVideoSessionInput {
  title?: string;
  scheduledAt?: string | null;
  audience?: string | null;
  status?: string;
}

export class VideoSessionService {
  private readonly sessions: VideoSessionRepository;

  constructor(private readonly db: SqlClient) {
    this.sessions = new VideoSessionRepository(db);
  }

  async list(clubId: string, query: VideoSessionListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !VIDEO_SESSION_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown video session status: ${query.status}`);
    }

    const { rows, total } = await this.sessions.list(clubId, {
      status: query.status,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toVideoSession), total, page, limit);
  }

  async get(clubId: string, sessionId: string) {
    const row = await this.sessions.findById(clubId, sessionId);
    if (!row) {
      throw videoSessionNotFound(sessionId);
    }
    return toVideoSession(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateVideoSessionInput,
    correlationId?: string,
  ) {
    const session = await this.sessions.create({
      clubId,
      title: input.title,
      scheduledAt: input.scheduledAt,
      audience: input.audience,
    });

    await new EventOutboxWriter(this.db).append(
      createVideoSessionEvent(
        "created",
        toVideoSession(session),
        domainEventMeta(clubId, actorId, "video_session", session.id, correlationId),
      ),
    );

    return toVideoSession(session);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    sessionId: string,
    fields: UpdateVideoSessionInput,
    correlationId?: string,
  ) {
    const existing = await this.sessions.findById(clubId, sessionId);
    if (!existing) {
      throw videoSessionNotFound(sessionId);
    }

    if (fields.status !== undefined) {
      if (!VIDEO_SESSION_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown video session status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          VIDEO_SESSION_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw videoSessionInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await this.sessions.update(clubId, sessionId, {
      title: fields.title,
      scheduledAt: fields.scheduledAt,
      audience: fields.audience,
      status: fields.status,
    });
    if (!updated) {
      throw videoSessionNotFound(sessionId);
    }

    const meta = domainEventMeta(
      clubId,
      actorId,
      "video_session",
      sessionId,
      correlationId,
    );
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "held" && existing.status !== "held") {
      await outbox.append(
        createVideoSessionEvent("held", toVideoSession(updated), meta),
      );
    } else if (fields.status === "planned" && existing.status !== "planned") {
      await outbox.append(
        createVideoSessionEvent("reopened", toVideoSession(updated), meta),
      );
    } else {
      await outbox.append(
        createVideoSessionEvent(
          "updated",
          { sessionId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toVideoSession(updated);
  }
}

export async function getVideoSessionService(): Promise<VideoSessionService> {
  return new VideoSessionService(await getDatabaseClient());
}
