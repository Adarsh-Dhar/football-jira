import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ObjectivesRepository,
  toObjectives,
} from "../repositories/objectives.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  objectivesNotFound,
  objectivesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createObjectivesEvent, objectivesEventNames } from "../events/index.ts";
import {
  OBJECTIVES_STATUSES,
  OBJECTIVES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ObjectivesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateObjectivesInput {
  title: string;
  seasonId?: string;
  departmentId?: string;
  ownerId?: string;
}

export interface UpdateObjectivesInput {
  title?: string;
  seasonId?: string;
  departmentId?: string;
  ownerId?: string;
  status?: string;
}


export class ObjectivesService {
  private readonly repo: ObjectivesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ObjectivesRepository(db);
  }

  async list(clubId: string, query: ObjectivesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !OBJECTIVES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown objectives status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toObjectives), total, page, limit);
  }

  async get(clubId: string, objectivesId: string) {
    const row = await this.repo.findById(clubId, objectivesId);
    if (!row) {
      throw objectivesNotFound(objectivesId);
    }
    return toObjectives(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateObjectivesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ObjectivesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        seasonId: input.seasonId,
        departmentId: input.departmentId,
        ownerId: input.ownerId,
      });

      await outbox.append(
        createObjectivesEvent(
          "created",
          toObjectives(row),
          domainEventMeta(clubId, actorId, "objectives", row.id, correlationId),
        ),
      );
      return row;
    });

    return toObjectives(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    objectivesId: string,
    fields: UpdateObjectivesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, objectivesId);
    if (!existing) {
      throw objectivesNotFound(objectivesId);
    }

    if (fields.status !== undefined) {
      if (!OBJECTIVES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown objectives status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          OBJECTIVES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw objectivesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ObjectivesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, objectivesId, {
        title: fields.title,
        seasonId: fields.seasonId,
        departmentId: fields.departmentId,
        ownerId: fields.ownerId,
        status: fields.status,
      });
      if (!row) {
        throw objectivesNotFound(objectivesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "objectives",
        objectivesId,
        correlationId,
      );
      const mapped = toObjectives(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createObjectivesEvent(
            fields.status as keyof typeof objectivesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createObjectivesEvent(
          "updated",
          { objectivesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toObjectives(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    objectivesId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      objectivesId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    objectivesId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, objectivesId);
    if (!existing) {
      throw objectivesNotFound(objectivesId);
    }
    if (
      !isValidTransition(
        OBJECTIVES_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw objectivesInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ObjectivesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, objectivesId, {
        status: targetStatus,
      });
      if (!row) {
        throw objectivesNotFound(objectivesId);
      }

      await outbox.append(
        createObjectivesEvent(
          targetStatus as keyof typeof objectivesEventNames,
          toObjectives(row),
          domainEventMeta(
            clubId,
            actorId,
            "objectives",
            objectivesId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toObjectives(updated);
  }

}

export async function getObjectivesService(): Promise<ObjectivesService> {
  return new ObjectivesService(await getDatabaseClient());
}
