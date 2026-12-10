import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SessionRepository,
  toSession,
} from "../repositories/session.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  sessionNotFound,
  sessionInvalidStatus,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSessionEvent } from "../events/index.ts";
import {
  SESSION_STATUSES,
  SESSION_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
  sameInstant,
} from "../utils/index.ts";

export interface SessionListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateSessionInput {
  title: string;
  sessionDate: string;
  startTime?: string;
  location?: string;
  focus?: string;
}

export interface UpdateSessionInput {
  title?: string;
  sessionDate?: string;
  startTime?: string | null;
  location?: string | null;
  focus?: string | null;
  status?: string;
}

export class SessionService {
  private readonly sessions: SessionRepository;

  constructor(private readonly db: SqlClient) {
    this.sessions = new SessionRepository(db);
  }

  async list(clubId: string, query: SessionListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SESSION_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown session status: ${query.status}`);
    }

    const { rows, total } = await this.sessions.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSession), total, page, limit);
  }

  async get(clubId: string, sessionId: string) {
    const row = await this.sessions.findById(clubId, sessionId);
    if (!row) {
      throw sessionNotFound(sessionId);
    }
    return toSession(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSessionInput,
    correlationId?: string,
  ) {
    const session = await this.sessions.create({
      clubId,
      title: input.title,
      sessionDate: input.sessionDate,
      startTime: input.startTime,
      location: input.location,
      focus: input.focus,
    });

    await new EventOutboxWriter(this.db).append(
      createSessionEvent(
        "created",
        toSession(session),
        domainEventMeta(clubId, actorId, "session", session.id, correlationId),
      ),
    );

    return toSession(session);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    sessionId: string,
    fields: UpdateSessionInput,
    correlationId?: string,
  ) {
    const existing = await this.sessions.findById(clubId, sessionId);
    if (!existing) {
      throw sessionNotFound(sessionId);
    }

    if (fields.status !== undefined) {
      if (!SESSION_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown session status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(SESSION_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw sessionInvalidStatus({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.sessions.update(clubId, sessionId, {
      title: fields.title,
      sessionDate: fields.sessionDate,
      startTime: fields.startTime,
      location: fields.location,
      focus: fields.focus,
      status: fields.status,
    });
    if (!updated) {
      throw sessionNotFound(sessionId);
    }

    const meta = domainEventMeta(clubId, actorId, "session", sessionId, correlationId);
    const outbox = new EventOutboxWriter(this.db);
    const view = toSession(updated);
    const dateChanged =
      fields.sessionDate !== undefined &&
      !sameInstant(fields.sessionDate, existing.session_date);

    if (fields.status === "cancelled" && existing.status !== "cancelled") {
      await outbox.append(
        createSessionEvent("cancelled", view, meta),
      );
    } else if (fields.status === "completed" && existing.status !== "completed") {
      await outbox.append(
        createSessionEvent("completed", view, meta),
      );
    } else if (fields.status === "planned" && existing.status === "cancelled") {
      await outbox.append(
        createSessionEvent("reinstated", view, meta),
      );
    } else if (dateChanged) {
      await outbox.append(
        createSessionEvent("rescheduled", view, meta),
      );
    } else {
      await outbox.append(
        createSessionEvent(
          "updated",
          { sessionId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return view;
  }
}

export async function getSessionService(): Promise<SessionService> {
  return new SessionService(await getDatabaseClient());
}
