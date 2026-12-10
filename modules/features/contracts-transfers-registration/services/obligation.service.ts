import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ObligationRepository,
  toObligation,
} from "../repositories/obligation.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  obligationNotFound,
  obligationInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createObligationEvent } from "../events/index.ts";
import {
  OBLIGATION_STATUSES,
  OBLIGATION_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ObligationListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateObligationInput {
  title: string;
  contractId?: string;
  obligationType?: string;
  dueOn?: string;
}

export interface UpdateObligationInput {
  title?: string;
  contractId?: string;
  obligationType?: string;
  dueOn?: string;
  status?: string;
}

const EVENT_KEY_FOR: Record<
  string,
  "met" | "lapsed" | undefined
> = {
  met: "met",
  lapsed: "lapsed",
};

export class ObligationService {
  private readonly obligations: ObligationRepository;

  constructor(private readonly db: SqlClient) {
    this.obligations = new ObligationRepository(db);
  }

  async list(clubId: string, query: ObligationListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !OBLIGATION_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown obligation status: ${query.status}`);
    }

    const { rows, total } = await this.obligations.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toObligation), total, page, limit);
  }

  async get(clubId: string, obligationId: string) {
    const row = await this.obligations.findById(clubId, obligationId);
    if (!row) {
      throw obligationNotFound(obligationId);
    }
    return toObligation(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateObligationInput,
    correlationId?: string,
  ) {
    const obligation = await withTransaction(this.db, async (tx) => {
      const repo = new ObligationRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        contractId: input.contractId,
        obligationType: input.obligationType,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createObligationEvent(
          "created",
          toObligation(row),
          domainEventMeta(clubId, actorId, "obligation", row.id, correlationId),
        ),
      );
      return row;
    });

    return toObligation(obligation);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    obligationId: string,
    fields: UpdateObligationInput,
    correlationId?: string,
  ) {
    const existing = await this.obligations.findById(clubId, obligationId);
    if (!existing) {
      throw obligationNotFound(obligationId);
    }

    if (fields.status !== undefined) {
      if (!OBLIGATION_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown obligation status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          OBLIGATION_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw obligationInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ObligationRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, obligationId, {
        title: fields.title,
        contractId: fields.contractId,
        obligationType: fields.obligationType,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw obligationNotFound(obligationId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "obligation",
        obligationId,
        correlationId,
      );
      const mapped = toObligation(row);

      if (fields.status && fields.status !== existing.status) {
        const eventKey = EVENT_KEY_FOR[fields.status];
        if (eventKey) {
          await outbox.append(
            createObligationEvent(eventKey, mapped, {
              ...meta,
              causationId: meta.correlationId,
            }),
          );
          return row;
        }
      }

      await outbox.append(
        createObligationEvent(
          "updated",
          { obligationId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toObligation(updated);
  }
}

export async function getObligationService(): Promise<ObligationService> {
  return new ObligationService(await getDatabaseClient());
}
