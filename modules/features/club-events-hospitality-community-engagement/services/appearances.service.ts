import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AppearancesRepository,
  toAppearances,
} from "../repositories/appearances.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  appearancesNotFound,
  appearancesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAppearancesEvent, appearancesEventNames } from "../events/index.ts";
import {
  APPEARANCES_STATUSES,
  APPEARANCES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AppearancesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAppearancesInput {
  eventId?: string;
  playerId: string;
  commitmentType: string;
  startsAt?: string;
}

export interface UpdateAppearancesInput {
  eventId?: string;
  playerId?: string;
  commitmentType?: string;
  startsAt?: string;
  status?: string;
}


export class AppearancesService {
  private readonly repo: AppearancesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AppearancesRepository(db);
  }

  async list(clubId: string, query: AppearancesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !APPEARANCES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown appearances status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAppearances), total, page, limit);
  }

  async get(clubId: string, appearancesId: string) {
    const row = await this.repo.findById(clubId, appearancesId);
    if (!row) {
      throw appearancesNotFound(appearancesId);
    }
    return toAppearances(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAppearancesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AppearancesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        eventId: input.eventId,
        playerId: input.playerId,
        commitmentType: input.commitmentType,
        startsAt: input.startsAt,
      });

      await outbox.append(
        createAppearancesEvent(
          "created",
          toAppearances(row),
          domainEventMeta(clubId, actorId, "appearances", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAppearances(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    appearancesId: string,
    fields: UpdateAppearancesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, appearancesId);
    if (!existing) {
      throw appearancesNotFound(appearancesId);
    }

    if (fields.status !== undefined) {
      if (!APPEARANCES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown appearances status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          APPEARANCES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw appearancesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AppearancesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, appearancesId, {
        eventId: fields.eventId,
        playerId: fields.playerId,
        commitmentType: fields.commitmentType,
        startsAt: fields.startsAt,
        status: fields.status,
      });
      if (!row) {
        throw appearancesNotFound(appearancesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "appearances",
        appearancesId,
        correlationId,
      );
      const mapped = toAppearances(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAppearancesEvent(
            fields.status as keyof typeof appearancesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAppearancesEvent(
          "updated",
          { appearancesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAppearances(updated);
  }
  /** approve -> completed */
  async approve(
    clubId: string,
    actorId: string | undefined,
    appearancesId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      appearancesId,
      "completed",
      correlationId,
    );
  }
  /** reject -> completed */
  async reject(
    clubId: string,
    actorId: string | undefined,
    appearancesId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      appearancesId,
      "completed",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    appearancesId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, appearancesId);
    if (!existing) {
      throw appearancesNotFound(appearancesId);
    }
    if (
      !isValidTransition(
        APPEARANCES_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw appearancesInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AppearancesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, appearancesId, {
        status: targetStatus,
      });
      if (!row) {
        throw appearancesNotFound(appearancesId);
      }

      await outbox.append(
        createAppearancesEvent(
          targetStatus as keyof typeof appearancesEventNames,
          toAppearances(row),
          domainEventMeta(
            clubId,
            actorId,
            "appearances",
            appearancesId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toAppearances(updated);
  }

}

export async function getAppearancesService(): Promise<AppearancesService> {
  return new AppearancesService(await getDatabaseClient());
}
