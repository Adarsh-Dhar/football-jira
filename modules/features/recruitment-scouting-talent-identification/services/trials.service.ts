import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TrialsRepository,
  toTrials,
} from "../repositories/trials.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  trialsNotFound,
  trialsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTrialsEvent, trialsEventNames } from "../events/index.ts";
import {
  TRIALS_STATUSES,
  TRIALS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TrialsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateTrialsInput {
  title: string;
  targetId?: string;
  startsOn?: string;
  endsOn?: string;
}

export interface UpdateTrialsInput {
  title?: string;
  targetId?: string;
  startsOn?: string;
  endsOn?: string;
  status?: string;
}


export class TrialsService {
  private readonly repo: TrialsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new TrialsRepository(db);
  }

  async list(clubId: string, query: TrialsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TRIALS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown trials status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTrials), total, page, limit);
  }

  async get(clubId: string, trialsId: string) {
    const row = await this.repo.findById(clubId, trialsId);
    if (!row) {
      throw trialsNotFound(trialsId);
    }
    return toTrials(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTrialsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new TrialsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        targetId: input.targetId,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
      });

      await outbox.append(
        createTrialsEvent(
          "created",
          toTrials(row),
          domainEventMeta(clubId, actorId, "trials", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTrials(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    trialsId: string,
    fields: UpdateTrialsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, trialsId);
    if (!existing) {
      throw trialsNotFound(trialsId);
    }

    if (fields.status !== undefined) {
      if (!TRIALS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown trials status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TRIALS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw trialsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TrialsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, trialsId, {
        title: fields.title,
        targetId: fields.targetId,
        startsOn: fields.startsOn,
        endsOn: fields.endsOn,
        status: fields.status,
      });
      if (!row) {
        throw trialsNotFound(trialsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "trials",
        trialsId,
        correlationId,
      );
      const mapped = toTrials(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createTrialsEvent(
            fields.status as keyof typeof trialsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createTrialsEvent(
          "updated",
          { trialsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTrials(updated);
  }

}

export async function getTrialsService(): Promise<TrialsService> {
  return new TrialsService(await getDatabaseClient());
}
