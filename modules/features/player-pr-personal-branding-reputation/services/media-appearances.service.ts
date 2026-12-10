import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MediaAppearancesRepository,
  toMediaAppearances,
} from "../repositories/media-appearances.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  mediaAppearancesNotFound,
  mediaAppearancesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMediaAppearancesEvent, mediaAppearancesEventNames } from "../events/index.ts";
import {
  MEDIA_APPEARANCES_STATUSES,
  MEDIA_APPEARANCES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MediaAppearancesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMediaAppearancesInput {
  playerId: string;
  title: string;
  startsAt?: string;
}

export interface UpdateMediaAppearancesInput {
  playerId?: string;
  title?: string;
  startsAt?: string;
  status?: string;
}


export class MediaAppearancesService {
  private readonly repo: MediaAppearancesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MediaAppearancesRepository(db);
  }

  async list(clubId: string, query: MediaAppearancesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MEDIA_APPEARANCES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown media-appearances status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMediaAppearances), total, page, limit);
  }

  async get(clubId: string, media_appearancesId: string) {
    const row = await this.repo.findById(clubId, media_appearancesId);
    if (!row) {
      throw mediaAppearancesNotFound(media_appearancesId);
    }
    return toMediaAppearances(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMediaAppearancesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MediaAppearancesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        title: input.title,
        startsAt: input.startsAt,
      });

      await outbox.append(
        createMediaAppearancesEvent(
          "created",
          toMediaAppearances(row),
          domainEventMeta(clubId, actorId, "media_appearances", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMediaAppearances(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    media_appearancesId: string,
    fields: UpdateMediaAppearancesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, media_appearancesId);
    if (!existing) {
      throw mediaAppearancesNotFound(media_appearancesId);
    }

    if (fields.status !== undefined) {
      if (!MEDIA_APPEARANCES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown media-appearances status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MEDIA_APPEARANCES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw mediaAppearancesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MediaAppearancesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, media_appearancesId, {
        playerId: fields.playerId,
        title: fields.title,
        startsAt: fields.startsAt,
        status: fields.status,
      });
      if (!row) {
        throw mediaAppearancesNotFound(media_appearancesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "media_appearances",
        media_appearancesId,
        correlationId,
      );
      const mapped = toMediaAppearances(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMediaAppearancesEvent(
            fields.status as keyof typeof mediaAppearancesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMediaAppearancesEvent(
          "updated",
          { media_appearancesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMediaAppearances(updated);
  }

}

export async function getMediaAppearancesService(): Promise<MediaAppearancesService> {
  return new MediaAppearancesService(await getDatabaseClient());
}
