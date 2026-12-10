import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SanctionNotificationsRepository,
  toSanctionNotifications,
} from "../repositories/sanction-notifications.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  sanctionNotificationsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSanctionNotificationsEvent, sanctionNotificationsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface SanctionNotificationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSanctionNotificationsInput {
  sanctionId: string;
  sentAt?: string;
  channel?: string;
}

export interface UpdateSanctionNotificationsInput {
  sanctionId?: string;
  sentAt?: string;
  channel?: string;
}


export class SanctionNotificationsService {
  private readonly repo: SanctionNotificationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SanctionNotificationsRepository(db);
  }

  async list(clubId: string, query: SanctionNotificationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toSanctionNotifications), total, page, limit);
  }

  async get(clubId: string, sanction_notificationsId: string) {
    const row = await this.repo.findById(clubId, sanction_notificationsId);
    if (!row) {
      throw sanctionNotificationsNotFound(sanction_notificationsId);
    }
    return toSanctionNotifications(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSanctionNotificationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SanctionNotificationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        sanctionId: input.sanctionId,
        sentAt: input.sentAt,
        channel: input.channel,
      });

      await outbox.append(
        createSanctionNotificationsEvent(
          "created",
          toSanctionNotifications(row),
          domainEventMeta(clubId, actorId, "sanction_notifications", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSanctionNotifications(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    sanction_notificationsId: string,
    fields: UpdateSanctionNotificationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, sanction_notificationsId);
    if (!existing) {
      throw sanctionNotificationsNotFound(sanction_notificationsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SanctionNotificationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, sanction_notificationsId, {
        sanctionId: fields.sanctionId,
        sentAt: fields.sentAt,
        channel: fields.channel,
      });
      if (!row) {
        throw sanctionNotificationsNotFound(sanction_notificationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "sanction_notifications",
        sanction_notificationsId,
        correlationId,
      );
      const mapped = toSanctionNotifications(row);



      await outbox.append(
        createSanctionNotificationsEvent(
          "updated",
          { sanction_notificationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSanctionNotifications(updated);
  }

}

export async function getSanctionNotificationsService(): Promise<SanctionNotificationsService> {
  return new SanctionNotificationsService(await getDatabaseClient());
}
