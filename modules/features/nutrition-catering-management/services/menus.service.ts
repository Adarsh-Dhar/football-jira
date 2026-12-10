import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MenusRepository,
  toMenus,
} from "../repositories/menus.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  menusNotFound,
  menusInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMenusEvent, menusEventNames } from "../events/index.ts";
import {
  MENUS_STATUSES,
  MENUS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MenusListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMenusInput {
  name: string;
  mealType?: string;
  items?: string;
}

export interface UpdateMenusInput {
  name?: string;
  mealType?: string;
  items?: string;
  status?: string;
}


export class MenusService {
  private readonly repo: MenusRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MenusRepository(db);
  }

  async list(clubId: string, query: MenusListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MENUS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown menus status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMenus), total, page, limit);
  }

  async get(clubId: string, menusId: string) {
    const row = await this.repo.findById(clubId, menusId);
    if (!row) {
      throw menusNotFound(menusId);
    }
    return toMenus(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMenusInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MenusRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        mealType: input.mealType,
        items: input.items,
      });

      await outbox.append(
        createMenusEvent(
          "created",
          toMenus(row),
          domainEventMeta(clubId, actorId, "menus", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMenus(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    menusId: string,
    fields: UpdateMenusInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, menusId);
    if (!existing) {
      throw menusNotFound(menusId);
    }

    if (fields.status !== undefined) {
      if (!MENUS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown menus status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MENUS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw menusInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MenusRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, menusId, {
        name: fields.name,
        mealType: fields.mealType,
        items: fields.items,
        status: fields.status,
      });
      if (!row) {
        throw menusNotFound(menusId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "menus",
        menusId,
        correlationId,
      );
      const mapped = toMenus(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMenusEvent(
            fields.status as keyof typeof menusEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMenusEvent(
          "updated",
          { menusId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMenus(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    menusId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      menusId,
      "approved",
      correlationId,
    );
  }
  /** reject -> approved */
  async reject(
    clubId: string,
    actorId: string | undefined,
    menusId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      menusId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    menusId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, menusId);
    if (!existing) {
      throw menusNotFound(menusId);
    }
    if (
      !isValidTransition(
        MENUS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw menusInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MenusRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, menusId, {
        status: targetStatus,
      });
      if (!row) {
        throw menusNotFound(menusId);
      }

      await outbox.append(
        createMenusEvent(
          targetStatus as keyof typeof menusEventNames,
          toMenus(row),
          domainEventMeta(
            clubId,
            actorId,
            "menus",
            menusId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toMenus(updated);
  }

}

export async function getMenusService(): Promise<MenusService> {
  return new MenusService(await getDatabaseClient());
}
