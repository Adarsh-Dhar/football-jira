import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CheckInsRepository,
  toCheckIns,
} from "../repositories/check-ins.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  checkInsNotFound,
  checkInsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCheckInsEvent, checkInsEventNames } from "../events/index.ts";
import {
  CHECK_INS_STATUSES,
  CHECK_INS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CheckInsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCheckInsInput {
  playerId: string;
  scheduledAt: string;
}

export interface UpdateCheckInsInput {
  playerId?: string;
  scheduledAt?: string;
  status?: string;
}


export class CheckInsService {
  private readonly repo: CheckInsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CheckInsRepository(db);
  }

  async list(clubId: string, query: CheckInsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CHECK_INS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown check-ins status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCheckIns), total, page, limit);
  }

  async get(clubId: string, check_insId: string) {
    const row = await this.repo.findById(clubId, check_insId);
    if (!row) {
      throw checkInsNotFound(check_insId);
    }
    return toCheckIns(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCheckInsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CheckInsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        scheduledAt: input.scheduledAt,
      });

      await outbox.append(
        createCheckInsEvent(
          "created",
          toCheckIns(row),
          domainEventMeta(clubId, actorId, "check_ins", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCheckIns(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    check_insId: string,
    fields: UpdateCheckInsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, check_insId);
    if (!existing) {
      throw checkInsNotFound(check_insId);
    }

    if (fields.status !== undefined) {
      if (!CHECK_INS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown check-ins status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CHECK_INS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw checkInsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CheckInsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, check_insId, {
        playerId: fields.playerId,
        scheduledAt: fields.scheduledAt,
        status: fields.status,
      });
      if (!row) {
        throw checkInsNotFound(check_insId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "check_ins",
        check_insId,
        correlationId,
      );
      const mapped = toCheckIns(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCheckInsEvent(
            fields.status as keyof typeof checkInsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createCheckInsEvent(
          "updated",
          { check_insId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCheckIns(updated);
  }

}

export async function getCheckInsService(): Promise<CheckInsService> {
  return new CheckInsService(await getDatabaseClient());
}
