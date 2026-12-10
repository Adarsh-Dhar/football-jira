import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RisksRepository,
  toRisks,
} from "../repositories/risks.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  risksNotFound,
  risksInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRisksEvent, risksEventNames } from "../events/index.ts";
import {
  RISKS_STATUSES,
  RISKS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RisksListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRisksInput {
  title: string;
  ownerId?: string;
  likelihood?: string;
  impact?: string;
  mitigation?: string;
}

export interface UpdateRisksInput {
  title?: string;
  ownerId?: string;
  likelihood?: string;
  impact?: string;
  mitigation?: string;
  status?: string;
}


export class RisksService {
  private readonly repo: RisksRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RisksRepository(db);
  }

  async list(clubId: string, query: RisksListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !RISKS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown risks status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRisks), total, page, limit);
  }

  async get(clubId: string, risksId: string) {
    const row = await this.repo.findById(clubId, risksId);
    if (!row) {
      throw risksNotFound(risksId);
    }
    return toRisks(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRisksInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RisksRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        ownerId: input.ownerId,
        likelihood: input.likelihood,
        impact: input.impact,
        mitigation: input.mitigation,
      });

      await outbox.append(
        createRisksEvent(
          "created",
          toRisks(row),
          domainEventMeta(clubId, actorId, "risks", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRisks(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    risksId: string,
    fields: UpdateRisksInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, risksId);
    if (!existing) {
      throw risksNotFound(risksId);
    }

    if (fields.status !== undefined) {
      if (!RISKS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown risks status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          RISKS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw risksInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RisksRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, risksId, {
        title: fields.title,
        ownerId: fields.ownerId,
        likelihood: fields.likelihood,
        impact: fields.impact,
        mitigation: fields.mitigation,
        status: fields.status,
      });
      if (!row) {
        throw risksNotFound(risksId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "risks",
        risksId,
        correlationId,
      );
      const mapped = toRisks(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createRisksEvent(
            fields.status as keyof typeof risksEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createRisksEvent(
          "updated",
          { risksId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRisks(updated);
  }

}

export async function getRisksService(): Promise<RisksService> {
  return new RisksService(await getDatabaseClient());
}
