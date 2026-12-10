import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AccreditationsRepository,
  toAccreditations,
} from "../repositories/accreditations.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  accreditationsNotFound,
  accreditationsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAccreditationsEvent, accreditationsEventNames } from "../events/index.ts";
import {
  ACCREDITATIONS_STATUSES,
  ACCREDITATIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AccreditationsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAccreditationsInput {
  title: string;
  outlet?: string;
  fixtureId?: string;
  applicant?: string;
}

export interface UpdateAccreditationsInput {
  title?: string;
  outlet?: string;
  fixtureId?: string;
  applicant?: string;
  status?: string;
}


export class AccreditationsService {
  private readonly repo: AccreditationsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AccreditationsRepository(db);
  }

  async list(clubId: string, query: AccreditationsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ACCREDITATIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown accreditations status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAccreditations), total, page, limit);
  }

  async get(clubId: string, accreditationsId: string) {
    const row = await this.repo.findById(clubId, accreditationsId);
    if (!row) {
      throw accreditationsNotFound(accreditationsId);
    }
    return toAccreditations(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAccreditationsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AccreditationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        outlet: input.outlet,
        fixtureId: input.fixtureId,
        applicant: input.applicant,
      });

      await outbox.append(
        createAccreditationsEvent(
          "created",
          toAccreditations(row),
          domainEventMeta(clubId, actorId, "accreditations", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAccreditations(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    accreditationsId: string,
    fields: UpdateAccreditationsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, accreditationsId);
    if (!existing) {
      throw accreditationsNotFound(accreditationsId);
    }

    if (fields.status !== undefined) {
      if (!ACCREDITATIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown accreditations status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ACCREDITATIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw accreditationsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AccreditationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, accreditationsId, {
        title: fields.title,
        outlet: fields.outlet,
        fixtureId: fields.fixtureId,
        applicant: fields.applicant,
        status: fields.status,
      });
      if (!row) {
        throw accreditationsNotFound(accreditationsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "accreditations",
        accreditationsId,
        correlationId,
      );
      const mapped = toAccreditations(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAccreditationsEvent(
            fields.status as keyof typeof accreditationsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAccreditationsEvent(
          "updated",
          { accreditationsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAccreditations(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    accreditationsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      accreditationsId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    accreditationsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, accreditationsId);
    if (!existing) {
      throw accreditationsNotFound(accreditationsId);
    }
    if (
      !isValidTransition(
        ACCREDITATIONS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw accreditationsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AccreditationsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, accreditationsId, {
        status: targetStatus,
      });
      if (!row) {
        throw accreditationsNotFound(accreditationsId);
      }

      await outbox.append(
        createAccreditationsEvent(
          targetStatus as keyof typeof accreditationsEventNames,
          toAccreditations(row),
          domainEventMeta(
            clubId,
            actorId,
            "accreditations",
            accreditationsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toAccreditations(updated);
  }

}

export async function getAccreditationsService(): Promise<AccreditationsService> {
  return new AccreditationsService(await getDatabaseClient());
}
