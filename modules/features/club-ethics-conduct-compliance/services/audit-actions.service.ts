import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  AuditActionsRepository,
  toAuditActions,
} from "../repositories/audit-actions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  auditActionsNotFound,
  auditActionsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createAuditActionsEvent, auditActionsEventNames } from "../events/index.ts";
import {
  AUDIT_ACTIONS_STATUSES,
  AUDIT_ACTIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface AuditActionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateAuditActionsInput {
  auditId: string;
  title: string;
  ownerId?: string;
  dueOn?: string;
}

export interface UpdateAuditActionsInput {
  auditId?: string;
  title?: string;
  ownerId?: string;
  dueOn?: string;
  status?: string;
}


export class AuditActionsService {
  private readonly repo: AuditActionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new AuditActionsRepository(db);
  }

  async list(clubId: string, query: AuditActionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !AUDIT_ACTIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown audit-actions status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toAuditActions), total, page, limit);
  }

  async get(clubId: string, audit_actionsId: string) {
    const row = await this.repo.findById(clubId, audit_actionsId);
    if (!row) {
      throw auditActionsNotFound(audit_actionsId);
    }
    return toAuditActions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateAuditActionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new AuditActionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        auditId: input.auditId,
        title: input.title,
        ownerId: input.ownerId,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createAuditActionsEvent(
          "created",
          toAuditActions(row),
          domainEventMeta(clubId, actorId, "audit_actions", row.id, correlationId),
        ),
      );
      return row;
    });

    return toAuditActions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    audit_actionsId: string,
    fields: UpdateAuditActionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, audit_actionsId);
    if (!existing) {
      throw auditActionsNotFound(audit_actionsId);
    }

    if (fields.status !== undefined) {
      if (!AUDIT_ACTIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown audit-actions status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          AUDIT_ACTIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw auditActionsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new AuditActionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, audit_actionsId, {
        auditId: fields.auditId,
        title: fields.title,
        ownerId: fields.ownerId,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw auditActionsNotFound(audit_actionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "audit_actions",
        audit_actionsId,
        correlationId,
      );
      const mapped = toAuditActions(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createAuditActionsEvent(
            fields.status as keyof typeof auditActionsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createAuditActionsEvent(
          "updated",
          { audit_actionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toAuditActions(updated);
  }

}

export async function getAuditActionsService(): Promise<AuditActionsService> {
  return new AuditActionsService(await getDatabaseClient());
}
