import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DelegationsRepository,
  toDelegations,
} from "../repositories/delegations.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  delegationsNotFound,
  delegationsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDelegationsEvent, delegationsEventNames } from "../events/index.ts";
import {
  DELEGATIONS_STATUSES,
  DELEGATIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DelegationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDelegationsInput {
  delegatorId: string;
  delegateId: string;
  scope: string;
  startsOn?: string;
  endsOn?: string;
}

export interface UpdateDelegationsInput {
  delegatorId?: string;
  delegateId?: string;
  scope?: string;
  startsOn?: string;
  endsOn?: string;
  status?: string;
}


export class DelegationsService {
  private readonly repo: DelegationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DelegationsRepository(db);
  }

  async list(clubId: string, query: DelegationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DELEGATIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown delegations status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDelegations), total, page, limit);
  }

  async get(clubId: string, delegationsId: string) {
    const row = await this.repo.findById(clubId, delegationsId);
    if (!row) {
      throw delegationsNotFound(delegationsId);
    }
    return toDelegations(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDelegationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DelegationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        delegatorId: input.delegatorId,
        delegateId: input.delegateId,
        scope: input.scope,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
      });

      await outbox.append(
        createDelegationsEvent(
          "created",
          toDelegations(row),
          domainEventMeta(clubId, actorId, "delegations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDelegations(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    delegationsId: string,
    fields: UpdateDelegationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, delegationsId);
    if (!existing) {
      throw delegationsNotFound(delegationsId);
    }

    if (fields.status !== undefined) {
      if (!DELEGATIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown delegations status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          DELEGATIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw delegationsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DelegationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, delegationsId, {
        delegatorId: fields.delegatorId,
        delegateId: fields.delegateId,
        scope: fields.scope,
        startsOn: fields.startsOn,
        endsOn: fields.endsOn,
        status: fields.status,
      });
      if (!row) {
        throw delegationsNotFound(delegationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "delegations",
        delegationsId,
        correlationId,
      );
      const mapped = toDelegations(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createDelegationsEvent(
            fields.status as keyof typeof delegationsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createDelegationsEvent(
          "updated",
          { delegationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDelegations(updated);
  }
  /** approve -> active */
  async approve(
    clubId: string,
    actorId: string | undefined,
    delegationsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      delegationsId,
      "active",
      correlationId,
    );
  }
  /** reject -> active */
  async reject(
    clubId: string,
    actorId: string | undefined,
    delegationsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      delegationsId,
      "active",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    delegationsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, delegationsId);
    if (!existing) {
      throw delegationsNotFound(delegationsId);
    }
    if (
      !isValidTransition(
        DELEGATIONS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw delegationsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DelegationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, delegationsId, {
        status: targetStatus,
      });
      if (!row) {
        throw delegationsNotFound(delegationsId);
      }

      await outbox.append(
        createDelegationsEvent(
          targetStatus as keyof typeof delegationsEventNames,
          toDelegations(row),
          domainEventMeta(
            clubId,
            actorId,
            "delegations",
            delegationsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toDelegations(updated);
  }

}

export async function getDelegationsService(): Promise<DelegationsService> {
  return new DelegationsService(await getDatabaseClient());
}
