import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ApprovalsRepository,
  toApprovals,
} from "../repositories/approvals.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  approvalsNotFound,
  approvalsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createApprovalsEvent, approvalsEventNames } from "../events/index.ts";
import {
  APPROVALS_STATUSES,
  APPROVALS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ApprovalsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateApprovalsInput {
  title: string;
  targetId?: string;
  approverId?: string;
  decidedAt?: string;
}

export interface UpdateApprovalsInput {
  title?: string;
  targetId?: string;
  approverId?: string;
  decidedAt?: string;
  status?: string;
}


export class ApprovalsService {
  private readonly repo: ApprovalsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ApprovalsRepository(db);
  }

  async list(clubId: string, query: ApprovalsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !APPROVALS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown approvals status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toApprovals), total, page, limit);
  }

  async get(clubId: string, approvalsId: string) {
    const row = await this.repo.findById(clubId, approvalsId);
    if (!row) {
      throw approvalsNotFound(approvalsId);
    }
    return toApprovals(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateApprovalsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ApprovalsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        targetId: input.targetId,
        approverId: input.approverId,
        decidedAt: input.decidedAt,
      });

      await outbox.append(
        createApprovalsEvent(
          "created",
          toApprovals(row),
          domainEventMeta(clubId, actorId, "approvals", row.id, correlationId),
        ),
      );
      return row;
    });

    return toApprovals(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    approvalsId: string,
    fields: UpdateApprovalsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, approvalsId);
    if (!existing) {
      throw approvalsNotFound(approvalsId);
    }

    if (fields.status !== undefined) {
      if (!APPROVALS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown approvals status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          APPROVALS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw approvalsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ApprovalsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, approvalsId, {
        title: fields.title,
        targetId: fields.targetId,
        approverId: fields.approverId,
        decidedAt: fields.decidedAt,
        status: fields.status,
      });
      if (!row) {
        throw approvalsNotFound(approvalsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "approvals",
        approvalsId,
        correlationId,
      );
      const mapped = toApprovals(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createApprovalsEvent(
            fields.status as keyof typeof approvalsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createApprovalsEvent(
          "updated",
          { approvalsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toApprovals(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    approvalsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      approvalsId,
      "approved",
      correlationId,
    );
  }
  /** reject -> rejected */
  async reject(
    clubId: string,
    actorId: string | undefined,
    approvalsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      approvalsId,
      "rejected",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    approvalsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, approvalsId);
    if (!existing) {
      throw approvalsNotFound(approvalsId);
    }
    if (
      !isValidTransition(
        APPROVALS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw approvalsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ApprovalsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, approvalsId, {
        status: targetStatus,
      });
      if (!row) {
        throw approvalsNotFound(approvalsId);
      }

      await outbox.append(
        createApprovalsEvent(
          targetStatus as keyof typeof approvalsEventNames,
          toApprovals(row),
          domainEventMeta(
            clubId,
            actorId,
            "approvals",
            approvalsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toApprovals(updated);
  }

}

export async function getApprovalsService(): Promise<ApprovalsService> {
  return new ApprovalsService(await getDatabaseClient());
}
