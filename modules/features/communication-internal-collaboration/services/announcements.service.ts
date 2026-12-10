import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AnnouncementsRepository,
  toAnnouncements,
} from "../repositories/announcements.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  announcementsNotFound,
  announcementsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAnnouncementsEvent, announcementsEventNames } from "../events/index.ts";
import {
  ANNOUNCEMENTS_STATUSES,
  ANNOUNCEMENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AnnouncementsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAnnouncementsInput {
  title: string;
  body?: string;
  audience?: string;
  publishedAt?: string;
}

export interface UpdateAnnouncementsInput {
  title?: string;
  body?: string;
  audience?: string;
  publishedAt?: string;
  status?: string;
}


export class AnnouncementsService {
  private readonly repo: AnnouncementsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AnnouncementsRepository(db);
  }

  async list(clubId: string, query: AnnouncementsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ANNOUNCEMENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown announcements status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAnnouncements), total, page, limit);
  }

  async get(clubId: string, announcementsId: string) {
    const row = await this.repo.findById(clubId, announcementsId);
    if (!row) {
      throw announcementsNotFound(announcementsId);
    }
    return toAnnouncements(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAnnouncementsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AnnouncementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        body: input.body,
        audience: input.audience,
        publishedAt: input.publishedAt,
      });

      await outbox.append(
        createAnnouncementsEvent(
          "created",
          toAnnouncements(row),
          domainEventMeta(clubId, actorId, "announcements", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAnnouncements(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    announcementsId: string,
    fields: UpdateAnnouncementsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, announcementsId);
    if (!existing) {
      throw announcementsNotFound(announcementsId);
    }

    if (fields.status !== undefined) {
      if (!ANNOUNCEMENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown announcements status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ANNOUNCEMENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw announcementsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AnnouncementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, announcementsId, {
        title: fields.title,
        body: fields.body,
        audience: fields.audience,
        publishedAt: fields.publishedAt,
        status: fields.status,
      });
      if (!row) {
        throw announcementsNotFound(announcementsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "announcements",
        announcementsId,
        correlationId,
      );
      const mapped = toAnnouncements(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAnnouncementsEvent(
            fields.status as keyof typeof announcementsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAnnouncementsEvent(
          "updated",
          { announcementsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAnnouncements(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    announcementsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      announcementsId,
      "approved",
      correlationId,
    );
  }
  /** publish -> published */
  async publish(
    clubId: string,
    actorId: string | undefined,
    announcementsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      announcementsId,
      "published",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    announcementsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, announcementsId);
    if (!existing) {
      throw announcementsNotFound(announcementsId);
    }
    if (
      !isValidTransition(
        ANNOUNCEMENTS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw announcementsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AnnouncementsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, announcementsId, {
        status: targetStatus,
      });
      if (!row) {
        throw announcementsNotFound(announcementsId);
      }

      await outbox.append(
        createAnnouncementsEvent(
          targetStatus as keyof typeof announcementsEventNames,
          toAnnouncements(row),
          domainEventMeta(
            clubId,
            actorId,
            "announcements",
            announcementsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toAnnouncements(updated);
  }

}

export async function getAnnouncementsService(): Promise<AnnouncementsService> {
  return new AnnouncementsService(await getDatabaseClient());
}
