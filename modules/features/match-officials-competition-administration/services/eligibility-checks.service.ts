import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  EligibilityChecksRepository,
  toEligibilityChecks,
} from "../repositories/eligibility-checks.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  eligibilityChecksNotFound,
  eligibilityChecksInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createEligibilityChecksEvent, eligibilityChecksEventNames } from "../events/index.ts";
import {
  ELIGIBILITY_CHECKS_STATUSES,
  ELIGIBILITY_CHECKS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface EligibilityChecksListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateEligibilityChecksInput {
  fixtureId: string;
  playerId: string;
  result?: string;
}

export interface UpdateEligibilityChecksInput {
  fixtureId?: string;
  playerId?: string;
  result?: string;
  status?: string;
}


export class EligibilityChecksService {
  private readonly repo: EligibilityChecksRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new EligibilityChecksRepository(db);
  }

  async list(clubId: string, query: EligibilityChecksListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ELIGIBILITY_CHECKS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown eligibility-checks status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toEligibilityChecks), total, page, limit);
  }

  async get(clubId: string, eligibility_checksId: string) {
    const row = await this.repo.findById(clubId, eligibility_checksId);
    if (!row) {
      throw eligibilityChecksNotFound(eligibility_checksId);
    }
    return toEligibilityChecks(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateEligibilityChecksInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new EligibilityChecksRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        fixtureId: input.fixtureId,
        playerId: input.playerId,
        result: input.result,
      });

      await outbox.append(
        createEligibilityChecksEvent(
          "created",
          toEligibilityChecks(row),
          domainEventMeta(clubId, actorId, "eligibility_checks", row.id, correlationId),
        ),
      );
      return row;
    });

    return toEligibilityChecks(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    eligibility_checksId: string,
    fields: UpdateEligibilityChecksInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, eligibility_checksId);
    if (!existing) {
      throw eligibilityChecksNotFound(eligibility_checksId);
    }

    if (fields.status !== undefined) {
      if (!ELIGIBILITY_CHECKS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown eligibility-checks status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ELIGIBILITY_CHECKS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw eligibilityChecksInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new EligibilityChecksRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, eligibility_checksId, {
        fixtureId: fields.fixtureId,
        playerId: fields.playerId,
        result: fields.result,
        status: fields.status,
      });
      if (!row) {
        throw eligibilityChecksNotFound(eligibility_checksId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "eligibility_checks",
        eligibility_checksId,
        correlationId,
      );
      const mapped = toEligibilityChecks(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createEligibilityChecksEvent(
            fields.status as keyof typeof eligibilityChecksEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createEligibilityChecksEvent(
          "updated",
          { eligibility_checksId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toEligibilityChecks(updated);
  }

}

export async function getEligibilityChecksService(): Promise<EligibilityChecksService> {
  return new EligibilityChecksService(await getDatabaseClient());
}
