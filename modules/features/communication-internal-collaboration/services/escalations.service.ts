import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  EscalationsRepository,
  toEscalations,
} from "../repositories/escalations.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  escalationsNotFound,
  escalationsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createEscalationsEvent, escalationsEventNames } from "../events/index.ts";
import {
  ESCALATIONS_STATUSES,
  ESCALATIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface EscalationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateEscalationsInput {
  title: string;
  raisedById?: string;
  ownerId?: string;
  severity?: string;
}

export interface UpdateEscalationsInput {
  title?: string;
  raisedById?: string;
  ownerId?: string;
  severity?: string;
  status?: string;
}


export class EscalationsService {
  private readonly repo: EscalationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new EscalationsRepository(db);
  }

  async list(clubId: string, query: EscalationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ESCALATIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown escalations status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toEscalations), total, page, limit);
  }

  async get(clubId: string, escalationsId: string) {
    const row = await this.repo.findById(clubId, escalationsId);
    if (!row) {
      throw escalationsNotFound(escalationsId);
    }
    return toEscalations(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateEscalationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new EscalationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        raisedById: input.raisedById,
        ownerId: input.ownerId,
        severity: input.severity,
      });

      await outbox.append(
        createEscalationsEvent(
          "created",
          toEscalations(row),
          domainEventMeta(clubId, actorId, "escalations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toEscalations(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    escalationsId: string,
    fields: UpdateEscalationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, escalationsId);
    if (!existing) {
      throw escalationsNotFound(escalationsId);
    }

    if (fields.status !== undefined) {
      if (!ESCALATIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown escalations status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ESCALATIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw escalationsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new EscalationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, escalationsId, {
        title: fields.title,
        raisedById: fields.raisedById,
        ownerId: fields.ownerId,
        severity: fields.severity,
        status: fields.status,
      });
      if (!row) {
        throw escalationsNotFound(escalationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "escalations",
        escalationsId,
        correlationId,
      );
      const mapped = toEscalations(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createEscalationsEvent(
            fields.status as keyof typeof escalationsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createEscalationsEvent(
          "updated",
          { escalationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toEscalations(updated);
  }
  /** resolve -> resolved */
  async resolve(
    clubId: string,
    actorId: string | undefined,
    escalationsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      escalationsId,
      "resolved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    escalationsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, escalationsId);
    if (!existing) {
      throw escalationsNotFound(escalationsId);
    }
    if (
      !isValidTransition(
        ESCALATIONS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw escalationsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new EscalationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, escalationsId, {
        status: targetStatus,
      });
      if (!row) {
        throw escalationsNotFound(escalationsId);
      }

      await outbox.append(
        createEscalationsEvent(
          targetStatus as keyof typeof escalationsEventNames,
          toEscalations(row),
          domainEventMeta(
            clubId,
            actorId,
            "escalations",
            escalationsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toEscalations(updated);
  }

}

export async function getEscalationsService(): Promise<EscalationsService> {
  return new EscalationsService(await getDatabaseClient());
}
