import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AppealsRepository,
  toAppeals,
} from "../repositories/appeals.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  appealsNotFound,
  appealsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAppealsEvent, appealsEventNames } from "../events/index.ts";
import {
  requestDomainApproval,
  resolveDomainApproval,
} from "../../../shared/operations/index.ts";
import {
  APPEALS_STATUSES,
  APPEALS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AppealsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAppealsInput {
  sanctionId: string;
  grounds: string;
}

export interface UpdateAppealsInput {
  sanctionId?: string;
  grounds?: string;
  status?: string;
}


export class AppealsService {
  private readonly repo: AppealsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AppealsRepository(db);
  }

  async list(clubId: string, query: AppealsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !APPEALS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown appeals status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAppeals), total, page, limit);
  }

  async get(clubId: string, appealsId: string) {
    const row = await this.repo.findById(clubId, appealsId);
    if (!row) {
      throw appealsNotFound(appealsId);
    }
    return toAppeals(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAppealsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AppealsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        sanctionId: input.sanctionId,
        grounds: input.grounds,
      });

      await outbox.append(
        createAppealsEvent(
          "created",
          toAppeals(row),
          domainEventMeta(clubId, actorId, "appeals", row.id, correlationId),
        ),
      );

      // Appeals are submitted for a disciplinary-panel decision.
      await requestDomainApproval(tx, {
        clubId,
        title: `Appeal against sanction ${input.sanctionId}`,
        description: input.grounds,
        payload: { sanctionId: input.sanctionId },
        sourceModule: "discipline",
        sourceRef: `appeal:${row.id}`,
        requestedByUserId: actorId,
      });
      return row;
    });

    return toAppeals(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    appealsId: string,
    fields: UpdateAppealsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, appealsId);
    if (!existing) {
      throw appealsNotFound(appealsId);
    }

    if (fields.status !== undefined) {
      if (!APPEALS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown appeals status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          APPEALS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw appealsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AppealsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, appealsId, {
        sanctionId: fields.sanctionId,
        grounds: fields.grounds,
        status: fields.status,
      });
      if (!row) {
        throw appealsNotFound(appealsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "appeals",
        appealsId,
        correlationId,
      );
      const mapped = toAppeals(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAppealsEvent(
            fields.status as keyof typeof appealsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAppealsEvent(
          "updated",
          { appealsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAppeals(updated);
  }
  /** approve -> overturned (appeal granted) */
  async approve(
    clubId: string,
    actorId: string | undefined,
    appealsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      appealsId,
      "overturned",
      correlationId,
    );
  }
  /** reject -> upheld (sanction stands) */
  async reject(
    clubId: string,
    actorId: string | undefined,
    appealsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      appealsId,
      "upheld",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    appealsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, appealsId);
    if (!existing) {
      throw appealsNotFound(appealsId);
    }
    if (
      !isValidTransition(
        APPEALS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw appealsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AppealsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, appealsId, {
        status: targetStatus,
      });
      if (!row) {
        throw appealsNotFound(appealsId);
      }

      await outbox.append(
        createAppealsEvent(
          targetStatus as keyof typeof appealsEventNames,
          toAppeals(row),
          domainEventMeta(
            clubId,
            actorId,
            "appeals",
            appealsId,
            correlationId,
          ),
        ),
      );

      if (targetStatus === "overturned" || targetStatus === "upheld") {
        await resolveDomainApproval(tx, {
          clubId,
          sourceModule: "discipline",
          sourceRef: `appeal:${appealsId}`,
          decision: targetStatus === "overturned" ? "approved" : "rejected",
          actorUserId: actorId,
        });
      }
      return row;
    });

    return toAppeals(updated);
  }

}

export async function getAppealsService(): Promise<AppealsService> {
  return new AppealsService(await getDatabaseClient());
}
