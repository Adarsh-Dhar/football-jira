import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SecurityPlansRepository,
  toSecurityPlans,
} from "../repositories/security-plans.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  securityPlansNotFound,
  securityPlansInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSecurityPlansEvent, securityPlansEventNames } from "../events/index.ts";
import {
  SECURITY_PLANS_STATUSES,
  SECURITY_PLANS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SecurityPlansListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSecurityPlansInput {
  title: string;
  fixtureId?: string;
  planType?: string;
  documentKey?: string;
}

export interface UpdateSecurityPlansInput {
  title?: string;
  fixtureId?: string;
  planType?: string;
  documentKey?: string;
  status?: string;
}


export class SecurityPlansService {
  private readonly repo: SecurityPlansRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SecurityPlansRepository(db);
  }

  async list(clubId: string, query: SecurityPlansListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SECURITY_PLANS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown security-plans status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSecurityPlans), total, page, limit);
  }

  async get(clubId: string, security_plansId: string) {
    const row = await this.repo.findById(clubId, security_plansId);
    if (!row) {
      throw securityPlansNotFound(security_plansId);
    }
    return toSecurityPlans(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSecurityPlansInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SecurityPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        fixtureId: input.fixtureId,
        planType: input.planType,
        documentKey: input.documentKey,
      });

      await outbox.append(
        createSecurityPlansEvent(
          "created",
          toSecurityPlans(row),
          domainEventMeta(clubId, actorId, "security_plans", row.id, correlationId),
        ),
      );
      return row;
    });

    return toSecurityPlans(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    security_plansId: string,
    fields: UpdateSecurityPlansInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, security_plansId);
    if (!existing) {
      throw securityPlansNotFound(security_plansId);
    }

    if (fields.status !== undefined) {
      if (!SECURITY_PLANS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown security-plans status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SECURITY_PLANS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw securityPlansInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SecurityPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, security_plansId, {
        title: fields.title,
        fixtureId: fields.fixtureId,
        planType: fields.planType,
        documentKey: fields.documentKey,
        status: fields.status,
      });
      if (!row) {
        throw securityPlansNotFound(security_plansId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "security_plans",
        security_plansId,
        correlationId,
      );
      const mapped = toSecurityPlans(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSecurityPlansEvent(
            fields.status as keyof typeof securityPlansEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSecurityPlansEvent(
          "updated",
          { security_plansId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSecurityPlans(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    security_plansId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      security_plansId,
      "approved",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    security_plansId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, security_plansId);
    if (!existing) {
      throw securityPlansNotFound(security_plansId);
    }
    if (
      !isValidTransition(
        SECURITY_PLANS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw securityPlansInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SecurityPlansRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, security_plansId, {
        status: targetStatus,
      });
      if (!row) {
        throw securityPlansNotFound(security_plansId);
      }

      await outbox.append(
        createSecurityPlansEvent(
          targetStatus as keyof typeof securityPlansEventNames,
          toSecurityPlans(row),
          domainEventMeta(
            clubId,
            actorId,
            "security_plans",
            security_plansId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toSecurityPlans(updated);
  }

}

export async function getSecurityPlansService(): Promise<SecurityPlansService> {
  return new SecurityPlansService(await getDatabaseClient());
}
