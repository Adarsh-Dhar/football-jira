import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  WorkloadConcernsRepository,
  toWorkloadConcerns,
} from "../repositories/workload-concerns.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  workloadConcernsNotFound,
  workloadConcernsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createWorkloadConcernsEvent, workloadConcernsEventNames } from "../events/index.ts";
import {
  WORKLOAD_CONCERNS_STATUSES,
  WORKLOAD_CONCERNS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface WorkloadConcernsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateWorkloadConcernsInput {
  playerId: string;
  summary: string;
}

export interface UpdateWorkloadConcernsInput {
  playerId?: string;
  summary?: string;
  status?: string;
}


export class WorkloadConcernsService {
  private readonly repo: WorkloadConcernsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new WorkloadConcernsRepository(db);
  }

  async list(clubId: string, query: WorkloadConcernsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !WORKLOAD_CONCERNS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown workload-concerns status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toWorkloadConcerns), total, page, limit);
  }

  async get(clubId: string, workload_concernsId: string) {
    const row = await this.repo.findById(clubId, workload_concernsId);
    if (!row) {
      throw workloadConcernsNotFound(workload_concernsId);
    }
    return toWorkloadConcerns(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateWorkloadConcernsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new WorkloadConcernsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        summary: input.summary,
      });

      await outbox.append(
        createWorkloadConcernsEvent(
          "created",
          toWorkloadConcerns(row),
          domainEventMeta(clubId, actorId, "workload_concerns", row.id, correlationId),
        ),
      );
      return row;
    });

    return toWorkloadConcerns(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    workload_concernsId: string,
    fields: UpdateWorkloadConcernsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, workload_concernsId);
    if (!existing) {
      throw workloadConcernsNotFound(workload_concernsId);
    }

    if (fields.status !== undefined) {
      if (!WORKLOAD_CONCERNS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown workload-concerns status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          WORKLOAD_CONCERNS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw workloadConcernsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new WorkloadConcernsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, workload_concernsId, {
        playerId: fields.playerId,
        summary: fields.summary,
        status: fields.status,
      });
      if (!row) {
        throw workloadConcernsNotFound(workload_concernsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "workload_concerns",
        workload_concernsId,
        correlationId,
      );
      const mapped = toWorkloadConcerns(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createWorkloadConcernsEvent(
            fields.status as keyof typeof workloadConcernsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createWorkloadConcernsEvent(
          "updated",
          { workload_concernsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toWorkloadConcerns(updated);
  }

}

export async function getWorkloadConcernsService(): Promise<WorkloadConcernsService> {
  return new WorkloadConcernsService(await getDatabaseClient());
}
