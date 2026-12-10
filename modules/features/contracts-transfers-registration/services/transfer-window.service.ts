import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TransferWindowRepository,
  toTransferWindow,
} from "../repositories/transfer-window.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  transferWindowNotFound,
  transferWindowInvalidTransition,
  transferWindowInvalidDates,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTransferWindowEvent } from "../events/index.ts";
import {
  TRANSFER_WINDOW_STATUSES,
  TRANSFER_WINDOW_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TransferWindowListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateTransferWindowInput {
  title: string;
  opensOn?: string;
  closesOn?: string;
}

export interface UpdateTransferWindowInput {
  title?: string;
  opensOn?: string;
  closesOn?: string;
  status?: string;
}

const EVENT_KEY_FOR: Record<
  string,
  "opened" | "closed" | undefined
> = {
  open: "opened",
  closed: "closed",
};

function assertWindowDates(
  opensOn: string | undefined,
  closesOn: string | undefined,
): void {
  if (opensOn && closesOn && closesOn <= opensOn) {
    throw transferWindowInvalidDates({ opensOn, closesOn });
  }
}

export class TransferWindowService {
  private readonly windows: TransferWindowRepository;

  constructor(private readonly db: SqlClient) {
    this.windows = new TransferWindowRepository(db);
  }

  async list(clubId: string, query: TransferWindowListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !TRANSFER_WINDOW_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown transfer window status: ${query.status}`);
    }

    const { rows, total } = await this.windows.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTransferWindow), total, page, limit);
  }

  async get(clubId: string, windowId: string) {
    const row = await this.windows.findById(clubId, windowId);
    if (!row) {
      throw transferWindowNotFound(windowId);
    }
    return toTransferWindow(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTransferWindowInput,
    correlationId?: string,
  ) {
    assertWindowDates(input.opensOn, input.closesOn);

    const window = await withTransaction(this.db, async (tx) => {
      const repo = new TransferWindowRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        opensOn: input.opensOn,
        closesOn: input.closesOn,
      });

      await outbox.append(
        createTransferWindowEvent(
          "created",
          toTransferWindow(row),
          domainEventMeta(clubId, actorId, "transfer_window", row.id, correlationId),
        ),
      );
      return row;
    });

    return toTransferWindow(window);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    windowId: string,
    fields: UpdateTransferWindowInput,
    correlationId?: string,
  ) {
    const existing = await this.windows.findById(clubId, windowId);
    if (!existing) {
      throw transferWindowNotFound(windowId);
    }

    const opensOn = fields.opensOn ?? existing.opens_on ?? undefined;
    const closesOn = fields.closesOn ?? existing.closes_on ?? undefined;
    assertWindowDates(opensOn, closesOn);

    if (fields.status !== undefined) {
      if (!TRANSFER_WINDOW_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown transfer window status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          TRANSFER_WINDOW_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw transferWindowInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new TransferWindowRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, windowId, {
        title: fields.title,
        opensOn: fields.opensOn,
        closesOn: fields.closesOn,
        status: fields.status,
      });
      if (!row) {
        throw transferWindowNotFound(windowId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "transfer_window",
        windowId,
        correlationId,
      );
      const mapped = toTransferWindow(row);

      if (fields.status && fields.status !== existing.status) {
        const eventKey = EVENT_KEY_FOR[fields.status];
        if (eventKey) {
          await outbox.append(
            createTransferWindowEvent(eventKey, mapped, {
              ...meta,
              causationId: meta.correlationId,
            }),
          );
          return row;
        }
      }

      await outbox.append(
        createTransferWindowEvent(
          "updated",
          { windowId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toTransferWindow(updated);
  }
}

export async function getTransferWindowService(): Promise<TransferWindowService> {
  return new TransferWindowService(await getDatabaseClient());
}
