import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/index.ts";
import {
  invalidNotificationTransition,
  notificationNotFound,
} from "../errors/index.ts";
import { createNotificationEvent } from "../events/index.ts";
import {
  NotificationRepository,
  toNotification,
} from "../repositories/notifications.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import type { PageQuery, PageResult } from "../types/index.ts";
import { pageMeta } from "../types/index.ts";

export const NOTIFICATION_STATUSES = [
  "unread",
  "read",
  "dismissed",
] as const;

export type NotificationStatus =
  (typeof NOTIFICATION_STATUSES)[number];

const TRANSITIONS: Record<
  NotificationStatus,
  NotificationStatus[]
> = {
  unread: ["read", "dismissed"],
  read: ["dismissed"],
  dismissed: [],
};

export const NOTIFICATION_SEVERITIES = [
  "info",
  "warning",
  "critical",
] as const;

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  notificationId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "notification",
    aggregateId: notificationId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

export interface NotificationListQuery extends PageQuery {
  status?: string;
  severity?: string;
  recipientId?: string;
}

export interface CreateNotificationInput {
  title: string;
  body?: string;
  recipientId?: string;
  severity?: string;
}

export interface UpdateNotificationInput
  extends Partial<CreateNotificationInput> {
  status?: string;
}

export class NotificationService {
  private readonly notifications: NotificationRepository;

  constructor(private readonly db: SqlClient) {
    this.notifications = new NotificationRepository(db);
  }

  private assertStatus(status: string) {
    if (
      !NOTIFICATION_STATUSES.includes(
        status as NotificationStatus,
      )
    ) {
      throw invalidNotificationTransition("unknown", status);
    }
  }

  async list(
    clubId: string,
    query: NotificationListQuery,
  ): Promise<PageResult<ReturnType<typeof toNotification>>> {
    if (query.status) {
      this.assertStatus(query.status);
    }
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;
    const { rows, total } = await this.notifications.list(
      clubId,
      {
        status: query.status,
        severity: query.severity,
        recipientId: query.recipientId,
        page,
        pageSize,
      },
    );

    return {
      data: rows.map(toNotification),
      meta: pageMeta(total, page, pageSize),
    };
  }

  async get(clubId: string, notificationId: string) {
    const row = await this.notifications.findById(
      clubId,
      notificationId,
    );
    if (!row) {
      throw notificationNotFound(notificationId);
    }
    return toNotification(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateNotificationInput,
    correlationId?: string,
  ) {
    const notification = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new NotificationRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const row = await repo.create({
          clubId,
          title: input.title,
          body: input.body,
          recipientId: input.recipientId,
          severity: input.severity,
        });

        await outbox.append(
          createNotificationEvent(
            "created",
            toNotification(row),
            domainEventMeta(
              clubId,
              actorId,
              row.id,
              correlationId,
            ),
          ),
        );
        return row;
      },
    );

    return toNotification(notification);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    notificationId: string,
    input: UpdateNotificationInput,
    correlationId?: string,
  ) {
    const existing = await this.notifications.findById(
      clubId,
      notificationId,
    );
    if (!existing) {
      throw notificationNotFound(notificationId);
    }

    const from = existing.status as NotificationStatus;
    let eventKey: "updated" | "read" | "dismissed" = "updated";

    if (input.status !== undefined) {
      this.assertStatus(input.status);
      const to = input.status as NotificationStatus;
      if (to !== from) {
        if (!TRANSITIONS[from].includes(to)) {
          throw invalidNotificationTransition(from, to);
        }
        eventKey =
          to === "read"
            ? "read"
            : to === "dismissed"
              ? "dismissed"
              : "updated";
      }
    } else if (from === "dismissed") {
      throw invalidNotificationTransition(from);
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new NotificationRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, notificationId, {
        title: input.title,
        body: input.body,
        recipientId: input.recipientId,
        severity: input.severity,
        status: input.status,
      });
      if (!row) {
        throw notificationNotFound(notificationId);
      }

      await outbox.append(
        createNotificationEvent(
          eventKey,
          {
            ...toNotification(row),
            previousStatus: from,
          },
          domainEventMeta(
            clubId,
            actorId,
            notificationId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toNotification(updated);
  }
}

export async function getNotificationService(): Promise<NotificationService> {
  return new NotificationService(await getDatabaseClient());
}
