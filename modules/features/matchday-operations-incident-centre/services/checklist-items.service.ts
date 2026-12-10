import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ChecklistItemsRepository,
  toChecklistItems,
} from "../repositories/checklist-items.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  checklistItemsNotFound,
  checklistItemsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createChecklistItemsEvent, checklistItemsEventNames } from "../events/index.ts";
import {
  CHECKLIST_ITEMS_STATUSES,
  CHECKLIST_ITEMS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ChecklistItemsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateChecklistItemsInput {
  title: string;
  planId?: string;
  departmentId?: string;
  ownerId?: string;
  dueAt?: string;
}

export interface UpdateChecklistItemsInput {
  title?: string;
  planId?: string;
  departmentId?: string;
  ownerId?: string;
  dueAt?: string;
  status?: string;
}


export class ChecklistItemsService {
  private readonly repo: ChecklistItemsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ChecklistItemsRepository(db);
  }

  async list(clubId: string, query: ChecklistItemsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CHECKLIST_ITEMS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown checklist-items status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toChecklistItems), total, page, limit);
  }

  async get(clubId: string, checklist_itemsId: string) {
    const row = await this.repo.findById(clubId, checklist_itemsId);
    if (!row) {
      throw checklistItemsNotFound(checklist_itemsId);
    }
    return toChecklistItems(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateChecklistItemsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ChecklistItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        planId: input.planId,
        departmentId: input.departmentId,
        ownerId: input.ownerId,
        dueAt: input.dueAt,
      });

      await outbox.append(
        createChecklistItemsEvent(
          "created",
          toChecklistItems(row),
          domainEventMeta(clubId, actorId, "checklist_items", row.id, correlationId),
        ),
      );
      return row;
    });

    return toChecklistItems(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    checklist_itemsId: string,
    fields: UpdateChecklistItemsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, checklist_itemsId);
    if (!existing) {
      throw checklistItemsNotFound(checklist_itemsId);
    }

    if (fields.status !== undefined) {
      if (!CHECKLIST_ITEMS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown checklist-items status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CHECKLIST_ITEMS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw checklistItemsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ChecklistItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, checklist_itemsId, {
        title: fields.title,
        planId: fields.planId,
        departmentId: fields.departmentId,
        ownerId: fields.ownerId,
        dueAt: fields.dueAt,
        status: fields.status,
      });
      if (!row) {
        throw checklistItemsNotFound(checklist_itemsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "checklist_items",
        checklist_itemsId,
        correlationId,
      );
      const mapped = toChecklistItems(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createChecklistItemsEvent(
            fields.status as keyof typeof checklistItemsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createChecklistItemsEvent(
          "updated",
          { checklist_itemsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toChecklistItems(updated);
  }
  /** complete -> done */
  async complete(
    clubId: string,
    actorId: string | undefined,
    checklist_itemsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      checklist_itemsId,
      "done",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    checklist_itemsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, checklist_itemsId);
    if (!existing) {
      throw checklistItemsNotFound(checklist_itemsId);
    }
    if (
      !isValidTransition(
        CHECKLIST_ITEMS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw checklistItemsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ChecklistItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, checklist_itemsId, {
        status: targetStatus,
      });
      if (!row) {
        throw checklistItemsNotFound(checklist_itemsId);
      }

      await outbox.append(
        createChecklistItemsEvent(
          targetStatus as keyof typeof checklistItemsEventNames,
          toChecklistItems(row),
          domainEventMeta(
            clubId,
            actorId,
            "checklist_items",
            checklist_itemsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toChecklistItems(updated);
  }

}

export async function getChecklistItemsService(): Promise<ChecklistItemsService> {
  return new ChecklistItemsService(await getDatabaseClient());
}
