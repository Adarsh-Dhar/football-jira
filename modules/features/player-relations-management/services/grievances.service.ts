import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  GrievancesRepository,
  toGrievances,
} from "../repositories/grievances.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  grievancesNotFound,
  grievancesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createGrievancesEvent, grievancesEventNames } from "../events/index.ts";
import {
  GRIEVANCES_STATUSES,
  GRIEVANCES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface GrievancesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateGrievancesInput {
  playerId: string;
  summary: string;
}

export interface UpdateGrievancesInput {
  playerId?: string;
  summary?: string;
  status?: string;
}


export class GrievancesService {
  private readonly repo: GrievancesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new GrievancesRepository(db);
  }

  async list(clubId: string, query: GrievancesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !GRIEVANCES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown grievances status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toGrievances), total, page, limit);
  }

  async get(clubId: string, grievancesId: string) {
    const row = await this.repo.findById(clubId, grievancesId);
    if (!row) {
      throw grievancesNotFound(grievancesId);
    }
    return toGrievances(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateGrievancesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new GrievancesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        summary: input.summary,
      });

      await outbox.append(
        createGrievancesEvent(
          "created",
          toGrievances(row),
          domainEventMeta(clubId, actorId, "grievances", row.id, correlationId),
        ),
      );
      return row;
    });

    return toGrievances(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    grievancesId: string,
    fields: UpdateGrievancesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, grievancesId);
    if (!existing) {
      throw grievancesNotFound(grievancesId);
    }

    if (fields.status !== undefined) {
      if (!GRIEVANCES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown grievances status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          GRIEVANCES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw grievancesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new GrievancesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, grievancesId, {
        playerId: fields.playerId,
        summary: fields.summary,
        status: fields.status,
      });
      if (!row) {
        throw grievancesNotFound(grievancesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "grievances",
        grievancesId,
        correlationId,
      );
      const mapped = toGrievances(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createGrievancesEvent(
            fields.status as keyof typeof grievancesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createGrievancesEvent(
          "updated",
          { grievancesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toGrievances(updated);
  }

}

export async function getGrievancesService(): Promise<GrievancesService> {
  return new GrievancesService(await getDatabaseClient());
}
