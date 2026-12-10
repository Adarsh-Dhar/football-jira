import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ReadinessChecklistsRepository,
  toReadinessChecklists,
} from "../repositories/readiness-checklists.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  readinessChecklistsNotFound,
  readinessChecklistsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createReadinessChecklistsEvent, readinessChecklistsEventNames } from "../events/index.ts";
import {
  READINESS_CHECKLISTS_STATUSES,
  READINESS_CHECKLISTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ReadinessChecklistsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateReadinessChecklistsInput {
  fixtureId?: string;
  title: string;
  items?: string;
}

export interface UpdateReadinessChecklistsInput {
  fixtureId?: string;
  title?: string;
  items?: string;
  status?: string;
}


export class ReadinessChecklistsService {
  private readonly repo: ReadinessChecklistsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ReadinessChecklistsRepository(db);
  }

  async list(clubId: string, query: ReadinessChecklistsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !READINESS_CHECKLISTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown readiness-checklists status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toReadinessChecklists), total, page, limit);
  }

  async get(clubId: string, readiness_checklistsId: string) {
    const row = await this.repo.findById(clubId, readiness_checklistsId);
    if (!row) {
      throw readinessChecklistsNotFound(readiness_checklistsId);
    }
    return toReadinessChecklists(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateReadinessChecklistsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ReadinessChecklistsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        fixtureId: input.fixtureId,
        title: input.title,
        items: input.items,
      });

      await outbox.append(
        createReadinessChecklistsEvent(
          "created",
          toReadinessChecklists(row),
          domainEventMeta(clubId, actorId, "readiness_checklists", row.id, correlationId),
        ),
      );
      return row;
    });

    return toReadinessChecklists(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    readiness_checklistsId: string,
    fields: UpdateReadinessChecklistsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, readiness_checklistsId);
    if (!existing) {
      throw readinessChecklistsNotFound(readiness_checklistsId);
    }

    if (fields.status !== undefined) {
      if (!READINESS_CHECKLISTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown readiness-checklists status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          READINESS_CHECKLISTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw readinessChecklistsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ReadinessChecklistsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, readiness_checklistsId, {
        fixtureId: fields.fixtureId,
        title: fields.title,
        items: fields.items,
        status: fields.status,
      });
      if (!row) {
        throw readinessChecklistsNotFound(readiness_checklistsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "readiness_checklists",
        readiness_checklistsId,
        correlationId,
      );
      const mapped = toReadinessChecklists(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createReadinessChecklistsEvent(
            fields.status as keyof typeof readinessChecklistsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createReadinessChecklistsEvent(
          "updated",
          { readiness_checklistsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toReadinessChecklists(updated);
  }

}

export async function getReadinessChecklistsService(): Promise<ReadinessChecklistsService> {
  return new ReadinessChecklistsService(await getDatabaseClient());
}
