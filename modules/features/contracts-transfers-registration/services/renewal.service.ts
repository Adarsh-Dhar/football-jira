import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RenewalRepository,
  toRenewal,
} from "../repositories/renewal.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  renewalNotFound,
  renewalInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRenewalEvent } from "../events/index.ts";
import {
  RENEWAL_STATUSES,
  RENEWAL_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RenewalListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateRenewalInput {
  title: string;
  contractId?: string;
  dueOn?: string;
}

export interface UpdateRenewalInput {
  title?: string;
  contractId?: string;
  dueOn?: string;
  status?: string;
}

const EVENT_KEY_FOR: Record<
  string,
  "agreed" | "declined" | undefined
> = {
  agreed: "agreed",
  declined: "declined",
};

export class RenewalService {
  private readonly renewals: RenewalRepository;

  constructor(private readonly db: SqlClient) {
    this.renewals = new RenewalRepository(db);
  }

  async list(clubId: string, query: RenewalListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !RENEWAL_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown renewal status: ${query.status}`);
    }

    const { rows, total } = await this.renewals.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRenewal), total, page, limit);
  }

  async get(clubId: string, renewalId: string) {
    const row = await this.renewals.findById(clubId, renewalId);
    if (!row) {
      throw renewalNotFound(renewalId);
    }
    return toRenewal(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRenewalInput,
    correlationId?: string,
  ) {
    const renewal = await withTransaction(this.db, async (tx) => {
      const repo = new RenewalRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        contractId: input.contractId,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createRenewalEvent(
          "created",
          toRenewal(row),
          domainEventMeta(clubId, actorId, "renewal", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRenewal(renewal);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    renewalId: string,
    fields: UpdateRenewalInput,
    correlationId?: string,
  ) {
    const existing = await this.renewals.findById(clubId, renewalId);
    if (!existing) {
      throw renewalNotFound(renewalId);
    }

    if (fields.status !== undefined) {
      if (!RENEWAL_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown renewal status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          RENEWAL_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw renewalInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RenewalRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, renewalId, {
        title: fields.title,
        contractId: fields.contractId,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw renewalNotFound(renewalId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "renewal",
        renewalId,
        correlationId,
      );
      const mapped = toRenewal(row);

      if (fields.status && fields.status !== existing.status) {
        const eventKey = EVENT_KEY_FOR[fields.status];
        if (eventKey) {
          await outbox.append(
            createRenewalEvent(eventKey, mapped, {
              ...meta,
              causationId: meta.correlationId,
            }),
          );
          return row;
        }
      }

      await outbox.append(
        createRenewalEvent(
          "updated",
          { renewalId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRenewal(updated);
  }
}

export async function getRenewalService(): Promise<RenewalService> {
  return new RenewalService(await getDatabaseClient());
}
