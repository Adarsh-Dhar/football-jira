import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  InvestigationsRepository,
  toInvestigations,
} from "../repositories/investigations.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  investigationsNotFound,
  investigationsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createInvestigationsEvent, investigationsEventNames } from "../events/index.ts";
import {
  INVESTIGATIONS_STATUSES,
  INVESTIGATIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface InvestigationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateInvestigationsInput {
  title: string;
  caseRef: string;
  leadId?: string;
}

export interface UpdateInvestigationsInput {
  title?: string;
  caseRef?: string;
  leadId?: string;
  status?: string;
}


export class InvestigationsService {
  private readonly repo: InvestigationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new InvestigationsRepository(db);
  }

  async list(clubId: string, query: InvestigationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !INVESTIGATIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown investigations status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toInvestigations), total, page, limit);
  }

  async get(clubId: string, investigationsId: string) {
    const row = await this.repo.findById(clubId, investigationsId);
    if (!row) {
      throw investigationsNotFound(investigationsId);
    }
    return toInvestigations(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateInvestigationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new InvestigationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        caseRef: input.caseRef,
        leadId: input.leadId,
      });

      await outbox.append(
        createInvestigationsEvent(
          "created",
          toInvestigations(row),
          domainEventMeta(clubId, actorId, "investigations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toInvestigations(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    investigationsId: string,
    fields: UpdateInvestigationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, investigationsId);
    if (!existing) {
      throw investigationsNotFound(investigationsId);
    }

    if (fields.status !== undefined) {
      if (!INVESTIGATIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown investigations status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          INVESTIGATIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw investigationsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new InvestigationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, investigationsId, {
        title: fields.title,
        caseRef: fields.caseRef,
        leadId: fields.leadId,
        status: fields.status,
      });
      if (!row) {
        throw investigationsNotFound(investigationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "investigations",
        investigationsId,
        correlationId,
      );
      const mapped = toInvestigations(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createInvestigationsEvent(
            fields.status as keyof typeof investigationsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createInvestigationsEvent(
          "updated",
          { investigationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toInvestigations(updated);
  }

}

export async function getInvestigationsService(): Promise<InvestigationsService> {
  return new InvestigationsService(await getDatabaseClient());
}
