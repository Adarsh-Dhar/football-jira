import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/index.ts";
import {
  invalidWidgetConfig,
  invalidWidgetTransition,
  widgetNotFound,
} from "../errors/index.ts";
import { createWidgetEvent } from "../events/index.ts";
import {
  WidgetRepository,
  toWidget,
} from "../repositories/widgets.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import type { PageQuery, PageResult } from "../types/index.ts";
import { pageMeta } from "../types/index.ts";

export const WIDGET_STATUSES = ["active", "disabled"] as const;

export type WidgetStatus = (typeof WIDGET_STATUSES)[number];

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  widgetId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "widget",
    aggregateId: widgetId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function assertConfig(
  config: Record<string, unknown> | undefined,
) {
  if (config === undefined) {
    return;
  }
  if (
    typeof config !== "object" ||
    config === null ||
    Array.isArray(config)
  ) {
    throw invalidWidgetConfig(
      "Widget config must be a JSON object",
    );
  }
}

export interface WidgetListQuery extends PageQuery {
  status?: string;
  widgetType?: string;
  ownerId?: string;
}

export interface CreateWidgetInput {
  title: string;
  widgetType: string;
  config?: Record<string, unknown>;
  ownerId?: string;
}

export interface UpdateWidgetInput extends Partial<CreateWidgetInput> {
  status?: string;
}

export class WidgetService {
  private readonly widgets: WidgetRepository;

  constructor(private readonly db: SqlClient) {
    this.widgets = new WidgetRepository(db);
  }

  private assertStatus(status: string) {
    if (!WIDGET_STATUSES.includes(status as WidgetStatus)) {
      throw invalidWidgetTransition("unknown", status);
    }
  }

  async list(
    clubId: string,
    query: WidgetListQuery,
  ): Promise<PageResult<ReturnType<typeof toWidget>>> {
    if (query.status) {
      this.assertStatus(query.status);
    }
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;
    const { rows, total } = await this.widgets.list(clubId, {
      status: query.status,
      widgetType: query.widgetType,
      ownerId: query.ownerId,
      page,
      pageSize,
    });

    return {
      data: rows.map(toWidget),
      meta: pageMeta(total, page, pageSize),
    };
  }

  async get(clubId: string, widgetId: string) {
    const row = await this.widgets.findById(clubId, widgetId);
    if (!row) {
      throw widgetNotFound(widgetId);
    }
    return toWidget(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateWidgetInput,
    correlationId?: string,
  ) {
    assertConfig(input.config);

    const widget = await withTransaction(this.db, async (tx) => {
      const repo = new WidgetRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        widgetType: input.widgetType,
        config: input.config,
        ownerId: input.ownerId,
      });

      await outbox.append(
        createWidgetEvent(
          "created",
          toWidget(row),
          domainEventMeta(clubId, actorId, row.id, correlationId),
        ),
      );
      return row;
    });

    return toWidget(widget);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    widgetId: string,
    input: UpdateWidgetInput,
    correlationId?: string,
  ) {
    const existing = await this.widgets.findById(clubId, widgetId);
    if (!existing) {
      throw widgetNotFound(widgetId);
    }

    const from = existing.status as WidgetStatus;
    let eventKey: "updated" | "enabled" | "disabled" = "updated";

    if (input.status !== undefined) {
      this.assertStatus(input.status);
      const to = input.status as WidgetStatus;
      if (to !== from) {
        // Widgets may be enabled and disabled freely.
        eventKey =
          to === "active" ? "enabled" : "disabled";
      }
    }

    assertConfig(input.config);

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new WidgetRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, widgetId, {
        title: input.title,
        widgetType: input.widgetType,
        config: input.config,
        ownerId: input.ownerId,
        status: input.status,
      });
      if (!row) {
        throw widgetNotFound(widgetId);
      }

      await outbox.append(
        createWidgetEvent(
          eventKey,
          {
            ...toWidget(row),
            previousStatus: from,
          },
          domainEventMeta(clubId, actorId, widgetId, correlationId),
        ),
      );
      return row;
    });

    return toWidget(updated);
  }
}

export async function getWidgetService(): Promise<WidgetService> {
  return new WidgetService(await getDatabaseClient());
}
