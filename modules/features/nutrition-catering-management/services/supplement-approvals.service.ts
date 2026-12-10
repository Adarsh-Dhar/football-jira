import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SupplementApprovalsRepository,
  toSupplementApprovals,
} from "../repositories/supplement-approvals.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  supplementApprovalsNotFound,
  supplementApprovalsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSupplementApprovalsEvent, supplementApprovalsEventNames } from "../events/index.ts";
import {
  SUPPLEMENT_APPROVALS_STATUSES,
  SUPPLEMENT_APPROVALS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SupplementApprovalsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSupplementApprovalsInput {
  playerId: string;
  product: string;
  reason?: string;
}

export interface UpdateSupplementApprovalsInput {
  playerId?: string;
  product?: string;
  reason?: string;
  status?: string;
}


export class SupplementApprovalsService {
  private readonly repo: SupplementApprovalsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SupplementApprovalsRepository(db);
  }

  async list(clubId: string, query: SupplementApprovalsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SUPPLEMENT_APPROVALS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown supplement-approvals status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSupplementApprovals), total, page, limit);
  }

  async get(clubId: string, supplement_approvalsId: string) {
    const row = await this.repo.findById(clubId, supplement_approvalsId);
    if (!row) {
      throw supplementApprovalsNotFound(supplement_approvalsId);
    }
    return toSupplementApprovals(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSupplementApprovalsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SupplementApprovalsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        product: input.product,
        reason: input.reason,
      });

      await outbox.append(
        createSupplementApprovalsEvent(
          "created",
          toSupplementApprovals(row),
          domainEventMeta(clubId, actorId, "supplement_approvals", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSupplementApprovals(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    supplement_approvalsId: string,
    fields: UpdateSupplementApprovalsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, supplement_approvalsId);
    if (!existing) {
      throw supplementApprovalsNotFound(supplement_approvalsId);
    }

    if (fields.status !== undefined) {
      if (!SUPPLEMENT_APPROVALS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown supplement-approvals status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SUPPLEMENT_APPROVALS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw supplementApprovalsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SupplementApprovalsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, supplement_approvalsId, {
        playerId: fields.playerId,
        product: fields.product,
        reason: fields.reason,
        status: fields.status,
      });
      if (!row) {
        throw supplementApprovalsNotFound(supplement_approvalsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "supplement_approvals",
        supplement_approvalsId,
        correlationId,
      );
      const mapped = toSupplementApprovals(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSupplementApprovalsEvent(
            fields.status as keyof typeof supplementApprovalsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSupplementApprovalsEvent(
          "updated",
          { supplement_approvalsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSupplementApprovals(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    supplement_approvalsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      supplement_approvalsId,
      "approved",
      correlationId,
    );
  }
  /** reject -> rejected */
  async reject(
    clubId: string,
    actorId: string | undefined,
    supplement_approvalsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      supplement_approvalsId,
      "rejected",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    supplement_approvalsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, supplement_approvalsId);
    if (!existing) {
      throw supplementApprovalsNotFound(supplement_approvalsId);
    }
    if (
      !isValidTransition(
        SUPPLEMENT_APPROVALS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw supplementApprovalsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SupplementApprovalsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, supplement_approvalsId, {
        status: targetStatus,
      });
      if (!row) {
        throw supplementApprovalsNotFound(supplement_approvalsId);
      }

      await outbox.append(
        createSupplementApprovalsEvent(
          targetStatus as keyof typeof supplementApprovalsEventNames,
          toSupplementApprovals(row),
          domainEventMeta(
            clubId,
            actorId,
            "supplement_approvals",
            supplement_approvalsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toSupplementApprovals(updated);
  }

}

export async function getSupplementApprovalsService(): Promise<SupplementApprovalsService> {
  return new SupplementApprovalsService(await getDatabaseClient());
}
