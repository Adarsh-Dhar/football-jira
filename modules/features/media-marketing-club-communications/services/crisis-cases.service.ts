import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CrisisCasesRepository,
  toCrisisCases,
} from "../repositories/crisis-cases.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  crisisCasesNotFound,
  crisisCasesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCrisisCasesEvent, crisisCasesEventNames } from "../events/index.ts";
import {
  CRISIS_CASES_STATUSES,
  CRISIS_CASES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CrisisCasesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCrisisCasesInput {
  title: string;
  severity?: string;
  plan?: string;
  ownerId?: string;
}

export interface UpdateCrisisCasesInput {
  title?: string;
  severity?: string;
  plan?: string;
  ownerId?: string;
  status?: string;
}


export class CrisisCasesService {
  private readonly repo: CrisisCasesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CrisisCasesRepository(db);
  }

  async list(clubId: string, query: CrisisCasesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CRISIS_CASES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown crisis-cases status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCrisisCases), total, page, limit);
  }

  async get(clubId: string, crisis_casesId: string) {
    const row = await this.repo.findById(clubId, crisis_casesId);
    if (!row) {
      throw crisisCasesNotFound(crisis_casesId);
    }
    return toCrisisCases(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCrisisCasesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CrisisCasesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        severity: input.severity,
        plan: input.plan,
        ownerId: input.ownerId,
      });

      await outbox.append(
        createCrisisCasesEvent(
          "created",
          toCrisisCases(row),
          domainEventMeta(clubId, actorId, "crisis_cases", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCrisisCases(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    crisis_casesId: string,
    fields: UpdateCrisisCasesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, crisis_casesId);
    if (!existing) {
      throw crisisCasesNotFound(crisis_casesId);
    }

    if (fields.status !== undefined) {
      if (!CRISIS_CASES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown crisis-cases status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CRISIS_CASES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw crisisCasesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CrisisCasesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, crisis_casesId, {
        title: fields.title,
        severity: fields.severity,
        plan: fields.plan,
        ownerId: fields.ownerId,
        status: fields.status,
      });
      if (!row) {
        throw crisisCasesNotFound(crisis_casesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "crisis_cases",
        crisis_casesId,
        correlationId,
      );
      const mapped = toCrisisCases(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCrisisCasesEvent(
            fields.status as keyof typeof crisisCasesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createCrisisCasesEvent(
          "updated",
          { crisis_casesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCrisisCases(updated);
  }
  /** resolve -> closed */
  async resolve(
    clubId: string,
    actorId: string | undefined,
    crisis_casesId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      crisis_casesId,
      "closed",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    crisis_casesId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, crisis_casesId);
    if (!existing) {
      throw crisisCasesNotFound(crisis_casesId);
    }
    if (
      !isValidTransition(
        CRISIS_CASES_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw crisisCasesInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CrisisCasesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, crisis_casesId, {
        status: targetStatus,
      });
      if (!row) {
        throw crisisCasesNotFound(crisis_casesId);
      }

      await outbox.append(
        createCrisisCasesEvent(
          targetStatus as keyof typeof crisisCasesEventNames,
          toCrisisCases(row),
          domainEventMeta(
            clubId,
            actorId,
            "crisis_cases",
            crisis_casesId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toCrisisCases(updated);
  }

}

export async function getCrisisCasesService(): Promise<CrisisCasesService> {
  return new CrisisCasesService(await getDatabaseClient());
}
