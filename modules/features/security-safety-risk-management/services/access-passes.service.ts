import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AccessPassesRepository,
  toAccessPasses,
} from "../repositories/access-passes.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  accessPassesNotFound,
  accessPassesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAccessPassesEvent, accessPassesEventNames } from "../events/index.ts";
import {
  ACCESS_PASSES_STATUSES,
  ACCESS_PASSES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AccessPassesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAccessPassesInput {
  title: string;
  holderId?: string;
  area?: string;
  validFromAt?: string;
  validToAt?: string;
}

export interface UpdateAccessPassesInput {
  title?: string;
  holderId?: string;
  area?: string;
  validFromAt?: string;
  validToAt?: string;
  status?: string;
}


export class AccessPassesService {
  private readonly repo: AccessPassesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AccessPassesRepository(db);
  }

  async list(clubId: string, query: AccessPassesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ACCESS_PASSES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown access-passes status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAccessPasses), total, page, limit);
  }

  async get(clubId: string, access_passesId: string) {
    const row = await this.repo.findById(clubId, access_passesId);
    if (!row) {
      throw accessPassesNotFound(access_passesId);
    }
    return toAccessPasses(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAccessPassesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AccessPassesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        holderId: input.holderId,
        area: input.area,
        validFromAt: input.validFromAt,
        validToAt: input.validToAt,
      });

      await outbox.append(
        createAccessPassesEvent(
          "created",
          toAccessPasses(row),
          domainEventMeta(clubId, actorId, "access_passes", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAccessPasses(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    access_passesId: string,
    fields: UpdateAccessPassesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, access_passesId);
    if (!existing) {
      throw accessPassesNotFound(access_passesId);
    }

    if (fields.status !== undefined) {
      if (!ACCESS_PASSES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown access-passes status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ACCESS_PASSES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw accessPassesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AccessPassesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, access_passesId, {
        title: fields.title,
        holderId: fields.holderId,
        area: fields.area,
        validFromAt: fields.validFromAt,
        validToAt: fields.validToAt,
        status: fields.status,
      });
      if (!row) {
        throw accessPassesNotFound(access_passesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "access_passes",
        access_passesId,
        correlationId,
      );
      const mapped = toAccessPasses(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAccessPassesEvent(
            fields.status as keyof typeof accessPassesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAccessPassesEvent(
          "updated",
          { access_passesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAccessPasses(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    access_passesId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      access_passesId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    access_passesId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, access_passesId);
    if (!existing) {
      throw accessPassesNotFound(access_passesId);
    }
    if (
      !isValidTransition(
        ACCESS_PASSES_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw accessPassesInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AccessPassesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, access_passesId, {
        status: targetStatus,
      });
      if (!row) {
        throw accessPassesNotFound(access_passesId);
      }

      await outbox.append(
        createAccessPassesEvent(
          targetStatus as keyof typeof accessPassesEventNames,
          toAccessPasses(row),
          domainEventMeta(
            clubId,
            actorId,
            "access_passes",
            access_passesId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toAccessPasses(updated);
  }

}

export async function getAccessPassesService(): Promise<AccessPassesService> {
  return new AccessPassesService(await getDatabaseClient());
}
