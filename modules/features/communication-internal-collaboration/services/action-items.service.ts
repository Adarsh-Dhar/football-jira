import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ActionItemsRepository,
  toActionItems,
} from "../repositories/action-items.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  actionItemsNotFound,
  actionItemsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createActionItemsEvent, actionItemsEventNames } from "../events/index.ts";
import {
  ACTION_ITEMS_STATUSES,
  ACTION_ITEMS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ActionItemsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateActionItemsInput {
  title: string;
  meetingId?: string;
  ownerId?: string;
  dueOn?: string;
}

export interface UpdateActionItemsInput {
  title?: string;
  meetingId?: string;
  ownerId?: string;
  dueOn?: string;
  status?: string;
}


export class ActionItemsService {
  private readonly repo: ActionItemsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ActionItemsRepository(db);
  }

  async list(clubId: string, query: ActionItemsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ACTION_ITEMS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown action-items status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toActionItems), total, page, limit);
  }

  async get(clubId: string, action_itemsId: string) {
    const row = await this.repo.findById(clubId, action_itemsId);
    if (!row) {
      throw actionItemsNotFound(action_itemsId);
    }
    return toActionItems(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateActionItemsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ActionItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        meetingId: input.meetingId,
        ownerId: input.ownerId,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createActionItemsEvent(
          "created",
          toActionItems(row),
          domainEventMeta(clubId, actorId, "action_items", row.id, correlationId),
        ),
      );
      return row;
    });

    return toActionItems(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    action_itemsId: string,
    fields: UpdateActionItemsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, action_itemsId);
    if (!existing) {
      throw actionItemsNotFound(action_itemsId);
    }

    if (fields.status !== undefined) {
      if (!ACTION_ITEMS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown action-items status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ACTION_ITEMS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw actionItemsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ActionItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, action_itemsId, {
        title: fields.title,
        meetingId: fields.meetingId,
        ownerId: fields.ownerId,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw actionItemsNotFound(action_itemsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "action_items",
        action_itemsId,
        correlationId,
      );
      const mapped = toActionItems(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createActionItemsEvent(
            fields.status as keyof typeof actionItemsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createActionItemsEvent(
          "updated",
          { action_itemsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toActionItems(updated);
  }
  /** complete -> cancelled */
  async complete(
    clubId: string,
    actorId: string | undefined,
    action_itemsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      action_itemsId,
      "cancelled",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    action_itemsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, action_itemsId);
    if (!existing) {
      throw actionItemsNotFound(action_itemsId);
    }
    if (
      !isValidTransition(
        ACTION_ITEMS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw actionItemsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ActionItemsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, action_itemsId, {
        status: targetStatus,
      });
      if (!row) {
        throw actionItemsNotFound(action_itemsId);
      }

      await outbox.append(
        createActionItemsEvent(
          targetStatus as keyof typeof actionItemsEventNames,
          toActionItems(row),
          domainEventMeta(
            clubId,
            actorId,
            "action_items",
            action_itemsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toActionItems(updated);
  }

}

export async function getActionItemsService(): Promise<ActionItemsService> {
  return new ActionItemsService(await getDatabaseClient());
}
