import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SeasonsRepository,
  toSeasons,
} from "../repositories/seasons.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  seasonsNotFound,
  seasonsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSeasonsEvent, seasonsEventNames } from "../events/index.ts";
import {
  SEASONS_STATUSES,
  SEASONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SeasonsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSeasonsInput {
  title: string;
  startsOn?: string;
  endsOn?: string;
}

export interface UpdateSeasonsInput {
  title?: string;
  startsOn?: string;
  endsOn?: string;
  status?: string;
}


export class SeasonsService {
  private readonly repo: SeasonsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SeasonsRepository(db);
  }

  async list(clubId: string, query: SeasonsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SEASONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown seasons status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSeasons), total, page, limit);
  }

  async get(clubId: string, seasonsId: string) {
    const row = await this.repo.findById(clubId, seasonsId);
    if (!row) {
      throw seasonsNotFound(seasonsId);
    }
    return toSeasons(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSeasonsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SeasonsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
      });

      await outbox.append(
        createSeasonsEvent(
          "created",
          toSeasons(row),
          domainEventMeta(clubId, actorId, "seasons", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSeasons(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    seasonsId: string,
    fields: UpdateSeasonsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, seasonsId);
    if (!existing) {
      throw seasonsNotFound(seasonsId);
    }

    if (fields.status !== undefined) {
      if (!SEASONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown seasons status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SEASONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw seasonsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SeasonsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, seasonsId, {
        title: fields.title,
        startsOn: fields.startsOn,
        endsOn: fields.endsOn,
        status: fields.status,
      });
      if (!row) {
        throw seasonsNotFound(seasonsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "seasons",
        seasonsId,
        correlationId,
      );
      const mapped = toSeasons(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSeasonsEvent(
            fields.status as keyof typeof seasonsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSeasonsEvent(
          "updated",
          { seasonsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSeasons(updated);
  }

}

export async function getSeasonsService(): Promise<SeasonsService> {
  return new SeasonsService(await getDatabaseClient());
}
