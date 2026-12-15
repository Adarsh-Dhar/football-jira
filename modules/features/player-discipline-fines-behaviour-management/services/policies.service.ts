import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  PoliciesRepository,
  toPolicies,
} from "../repositories/policies.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  policiesNotFound,
  policiesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createPoliciesEvent, policiesEventNames } from "../events/index.ts";
import {
  requestDomainApproval,
  resolveDomainApproval,
} from "../../../shared/operations/index.ts";
import {
  POLICIES_STATUSES,
  POLICIES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface PoliciesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreatePoliciesInput {
  title: string;
  version: string;
  effectiveFrom?: string;
}

export interface UpdatePoliciesInput {
  title?: string;
  version?: string;
  effectiveFrom?: string;
  status?: string;
}


export class PoliciesService {
  private readonly repo: PoliciesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new PoliciesRepository(db);
  }

  async list(clubId: string, query: PoliciesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !POLICIES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown policies status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toPolicies), total, page, limit);
  }

  async get(clubId: string, policiesId: string) {
    const row = await this.repo.findById(clubId, policiesId);
    if (!row) {
      throw policiesNotFound(policiesId);
    }
    return toPolicies(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreatePoliciesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new PoliciesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        version: input.version,
        effectiveFrom: input.effectiveFrom,
      });

      await outbox.append(
        createPoliciesEvent(
          "created",
          toPolicies(row),
          domainEventMeta(clubId, actorId, "policies", row.id, correlationId),
        ),
      );

      // Policies start as drafts awaiting approval before activation.
      await requestDomainApproval(tx, {
        clubId,
        title: `Policy: ${input.title} (v${input.version})`,
        payload: {
          version: input.version,
          effectiveFrom: input.effectiveFrom ?? null,
        },
        sourceModule: "discipline",
        sourceRef: `policy:${row.id}`,
        requestedByUserId: actorId,
      });
      return row;
    });

    return toPolicies(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    policiesId: string,
    fields: UpdatePoliciesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, policiesId);
    if (!existing) {
      throw policiesNotFound(policiesId);
    }

    if (fields.status !== undefined) {
      if (!POLICIES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown policies status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          POLICIES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw policiesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new PoliciesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, policiesId, {
        title: fields.title,
        version: fields.version,
        effectiveFrom: fields.effectiveFrom,
        status: fields.status,
      });
      if (!row) {
        throw policiesNotFound(policiesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "policies",
        policiesId,
        correlationId,
      );
      const mapped = toPolicies(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createPoliciesEvent(
            fields.status as keyof typeof policiesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createPoliciesEvent(
          "updated",
          { policiesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toPolicies(updated);
  }
  /** approve -> active */
  async approve(
    clubId: string,
    actorId: string | undefined,
    policiesId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      policiesId,
      "active",
      correlationId,
    );
  }
  /** reject -> draft (returned for revision) */
  async reject(
    clubId: string,
    actorId: string | undefined,
    policiesId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      policiesId,
      "draft",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    policiesId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, policiesId);
    if (!existing) {
      throw policiesNotFound(policiesId);
    }
    if (
      !isValidTransition(
        POLICIES_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw policiesInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new PoliciesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, policiesId, {
        status: targetStatus,
      });
      if (!row) {
        throw policiesNotFound(policiesId);
      }

      await outbox.append(
        createPoliciesEvent(
          targetStatus as keyof typeof policiesEventNames,
          toPolicies(row),
          domainEventMeta(
            clubId,
            actorId,
            "policies",
            policiesId,
            correlationId,
          ),
        ),
      );

      if (targetStatus === "active" || targetStatus === "draft") {
        await resolveDomainApproval(tx, {
          clubId,
          sourceModule: "discipline",
          sourceRef: `policy:${policiesId}`,
          decision: targetStatus === "active" ? "approved" : "rejected",
          actorUserId: actorId,
        });
      }
      return row;
    });

    return toPolicies(updated);
  }

}

export async function getPoliciesService(): Promise<PoliciesService> {
  return new PoliciesService(await getDatabaseClient());
}
