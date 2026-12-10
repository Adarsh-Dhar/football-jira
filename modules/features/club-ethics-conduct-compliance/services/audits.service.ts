import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AuditsRepository,
  toAudits,
} from "../repositories/audits.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  auditsNotFound,
  auditsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAuditsEvent, auditsEventNames } from "../events/index.ts";
import {
  AUDITS_STATUSES,
  AUDITS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AuditsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAuditsInput {
  title: string;
  scope?: string;
  dueOn?: string;
}

export interface UpdateAuditsInput {
  title?: string;
  scope?: string;
  dueOn?: string;
  status?: string;
}


export class AuditsService {
  private readonly repo: AuditsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AuditsRepository(db);
  }

  async list(clubId: string, query: AuditsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !AUDITS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown audits status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAudits), total, page, limit);
  }

  async get(clubId: string, auditsId: string) {
    const row = await this.repo.findById(clubId, auditsId);
    if (!row) {
      throw auditsNotFound(auditsId);
    }
    return toAudits(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAuditsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AuditsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        scope: input.scope,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createAuditsEvent(
          "created",
          toAudits(row),
          domainEventMeta(clubId, actorId, "audits", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAudits(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    auditsId: string,
    fields: UpdateAuditsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, auditsId);
    if (!existing) {
      throw auditsNotFound(auditsId);
    }

    if (fields.status !== undefined) {
      if (!AUDITS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown audits status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          AUDITS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw auditsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AuditsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, auditsId, {
        title: fields.title,
        scope: fields.scope,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw auditsNotFound(auditsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "audits",
        auditsId,
        correlationId,
      );
      const mapped = toAudits(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAuditsEvent(
            fields.status as keyof typeof auditsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAuditsEvent(
          "updated",
          { auditsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAudits(updated);
  }

}

export async function getAuditsService(): Promise<AuditsService> {
  return new AuditsService(await getDatabaseClient());
}
