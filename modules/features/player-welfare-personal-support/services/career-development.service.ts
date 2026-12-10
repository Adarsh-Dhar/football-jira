import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CareerDevelopmentRepository,
  toCareerDevelopment,
} from "../repositories/career-development.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  careerDevelopmentNotFound,
  careerDevelopmentInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCareerDevelopmentEvent, careerDevelopmentEventNames } from "../events/index.ts";
import {
  CAREER_DEVELOPMENT_STATUSES,
  CAREER_DEVELOPMENT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CareerDevelopmentListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCareerDevelopmentInput {
  playerId: string;
  planRef?: string;
}

export interface UpdateCareerDevelopmentInput {
  playerId?: string;
  planRef?: string;
  status?: string;
}


export class CareerDevelopmentService {
  private readonly repo: CareerDevelopmentRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CareerDevelopmentRepository(db);
  }

  async list(clubId: string, query: CareerDevelopmentListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CAREER_DEVELOPMENT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown career-development status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCareerDevelopment), total, page, limit);
  }

  async get(clubId: string, career_developmentId: string) {
    const row = await this.repo.findById(clubId, career_developmentId);
    if (!row) {
      throw careerDevelopmentNotFound(career_developmentId);
    }
    return toCareerDevelopment(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCareerDevelopmentInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CareerDevelopmentRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        planRef: input.planRef,
      });

      await outbox.append(
        createCareerDevelopmentEvent(
          "created",
          toCareerDevelopment(row),
          domainEventMeta(clubId, actorId, "career_development", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCareerDevelopment(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    career_developmentId: string,
    fields: UpdateCareerDevelopmentInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, career_developmentId);
    if (!existing) {
      throw careerDevelopmentNotFound(career_developmentId);
    }

    if (fields.status !== undefined) {
      if (!CAREER_DEVELOPMENT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown career-development status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CAREER_DEVELOPMENT_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw careerDevelopmentInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CareerDevelopmentRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, career_developmentId, {
        playerId: fields.playerId,
        planRef: fields.planRef,
        status: fields.status,
      });
      if (!row) {
        throw careerDevelopmentNotFound(career_developmentId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "career_development",
        career_developmentId,
        correlationId,
      );
      const mapped = toCareerDevelopment(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCareerDevelopmentEvent(
            fields.status as keyof typeof careerDevelopmentEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createCareerDevelopmentEvent(
          "updated",
          { career_developmentId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCareerDevelopment(updated);
  }

}

export async function getCareerDevelopmentService(): Promise<CareerDevelopmentService> {
  return new CareerDevelopmentService(await getDatabaseClient());
}
