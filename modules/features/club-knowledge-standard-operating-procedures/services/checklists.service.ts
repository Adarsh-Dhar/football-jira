import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ChecklistsRepository,
  toChecklists,
} from "../repositories/checklists.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  checklistsNotFound,
  checklistsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createChecklistsEvent, checklistsEventNames } from "../events/index.ts";
import {
  CHECKLISTS_STATUSES,
  CHECKLISTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ChecklistsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateChecklistsInput {
  title: string;
  context?: string;
  items?: string;
}

export interface UpdateChecklistsInput {
  title?: string;
  context?: string;
  items?: string;
  status?: string;
}


export class ChecklistsService {
  private readonly repo: ChecklistsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ChecklistsRepository(db);
  }

  async list(clubId: string, query: ChecklistsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CHECKLISTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown checklists status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toChecklists), total, page, limit);
  }

  async get(clubId: string, checklistsId: string) {
    const row = await this.repo.findById(clubId, checklistsId);
    if (!row) {
      throw checklistsNotFound(checklistsId);
    }
    return toChecklists(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateChecklistsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ChecklistsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        context: input.context,
        items: input.items,
      });

      await outbox.append(
        createChecklistsEvent(
          "created",
          toChecklists(row),
          domainEventMeta(clubId, actorId, "checklists", row.id, correlationId),
        ),
      );
      return row;
    });

    return toChecklists(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    checklistsId: string,
    fields: UpdateChecklistsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, checklistsId);
    if (!existing) {
      throw checklistsNotFound(checklistsId);
    }

    if (fields.status !== undefined) {
      if (!CHECKLISTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown checklists status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CHECKLISTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw checklistsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ChecklistsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, checklistsId, {
        title: fields.title,
        context: fields.context,
        items: fields.items,
        status: fields.status,
      });
      if (!row) {
        throw checklistsNotFound(checklistsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "checklists",
        checklistsId,
        correlationId,
      );
      const mapped = toChecklists(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createChecklistsEvent(
            fields.status as keyof typeof checklistsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createChecklistsEvent(
          "updated",
          { checklistsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toChecklists(updated);
  }

}

export async function getChecklistsService(): Promise<ChecklistsService> {
  return new ChecklistsService(await getDatabaseClient());
}
