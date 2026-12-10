import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DisciplinaryNoticesRepository,
  toDisciplinaryNotices,
} from "../repositories/disciplinary-notices.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  disciplinaryNoticesNotFound,
  disciplinaryNoticesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDisciplinaryNoticesEvent, disciplinaryNoticesEventNames } from "../events/index.ts";
import {
  DISCIPLINARY_NOTICES_STATUSES,
  DISCIPLINARY_NOTICES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DisciplinaryNoticesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDisciplinaryNoticesInput {
  playerId: string;
  noticeRef: string;
  issuedOn?: string;
}

export interface UpdateDisciplinaryNoticesInput {
  playerId?: string;
  noticeRef?: string;
  issuedOn?: string;
  status?: string;
}


export class DisciplinaryNoticesService {
  private readonly repo: DisciplinaryNoticesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DisciplinaryNoticesRepository(db);
  }

  async list(clubId: string, query: DisciplinaryNoticesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DISCIPLINARY_NOTICES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown disciplinary-notices status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDisciplinaryNotices), total, page, limit);
  }

  async get(clubId: string, disciplinary_noticesId: string) {
    const row = await this.repo.findById(clubId, disciplinary_noticesId);
    if (!row) {
      throw disciplinaryNoticesNotFound(disciplinary_noticesId);
    }
    return toDisciplinaryNotices(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDisciplinaryNoticesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DisciplinaryNoticesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        noticeRef: input.noticeRef,
        issuedOn: input.issuedOn,
      });

      await outbox.append(
        createDisciplinaryNoticesEvent(
          "created",
          toDisciplinaryNotices(row),
          domainEventMeta(clubId, actorId, "disciplinary_notices", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDisciplinaryNotices(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    disciplinary_noticesId: string,
    fields: UpdateDisciplinaryNoticesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, disciplinary_noticesId);
    if (!existing) {
      throw disciplinaryNoticesNotFound(disciplinary_noticesId);
    }

    if (fields.status !== undefined) {
      if (!DISCIPLINARY_NOTICES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown disciplinary-notices status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          DISCIPLINARY_NOTICES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw disciplinaryNoticesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DisciplinaryNoticesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, disciplinary_noticesId, {
        playerId: fields.playerId,
        noticeRef: fields.noticeRef,
        issuedOn: fields.issuedOn,
        status: fields.status,
      });
      if (!row) {
        throw disciplinaryNoticesNotFound(disciplinary_noticesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "disciplinary_notices",
        disciplinary_noticesId,
        correlationId,
      );
      const mapped = toDisciplinaryNotices(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createDisciplinaryNoticesEvent(
            fields.status as keyof typeof disciplinaryNoticesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createDisciplinaryNoticesEvent(
          "updated",
          { disciplinary_noticesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDisciplinaryNotices(updated);
  }

}

export async function getDisciplinaryNoticesService(): Promise<DisciplinaryNoticesService> {
  return new DisciplinaryNoticesService(await getDatabaseClient());
}
