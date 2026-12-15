import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SanctionsRepository,
  toSanctions,
} from "../repositories/sanctions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  sanctionsNotFound,
  sanctionsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createSanctionsEvent, sanctionsEventNames } from "../events/index.ts";
import {
  requestDomainApproval,
  resolveDomainApproval,
} from "../../../shared/operations/index.ts";
import {
  SANCTIONS_STATUSES,
  SANCTIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface SanctionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateSanctionsInput {
  incidentId: string;
  sanctionType: string;
  proposedAmount?: number;
  currency?: string;
}

export interface UpdateSanctionsInput {
  incidentId?: string;
  sanctionType?: string;
  proposedAmount?: number;
  currency?: string;
  status?: string;
}


export class SanctionsService {
  private readonly repo: SanctionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new SanctionsRepository(db);
  }

  async list(clubId: string, query: SanctionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SANCTIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown sanctions status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSanctions), total, page, limit);
  }

  async get(clubId: string, sanctionsId: string) {
    const row = await this.repo.findById(clubId, sanctionsId);
    if (!row) {
      throw sanctionsNotFound(sanctionsId);
    }
    return toSanctions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSanctionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new SanctionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        incidentId: input.incidentId,
        sanctionType: input.sanctionType,
        proposedAmount: input.proposedAmount,
        currency: input.currency,
      });

      await outbox.append(
        createSanctionsEvent(
          "created",
          toSanctions(row),
          domainEventMeta(clubId, actorId, "sanctions", row.id, correlationId),
        ),
      );

      // Sanctions start as 'proposed' and need disciplinary sign-off.
      await requestDomainApproval(tx, {
        clubId,
        title: `Sanction: ${input.sanctionType}`,
        description: input.proposedAmount != null
          ? `Proposed amount: ${input.proposedAmount} ${input.currency ?? ""}`.trim()
          : undefined,
        payload: {
          incidentId: input.incidentId,
          sanctionType: input.sanctionType,
          proposedAmount: input.proposedAmount ?? null,
        },
        sourceModule: "discipline",
        sourceRef: `sanction:${row.id}`,
        requestedByUserId: actorId,
      });
      return row;
    });

    return toSanctions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    sanctionsId: string,
    fields: UpdateSanctionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, sanctionsId);
    if (!existing) {
      throw sanctionsNotFound(sanctionsId);
    }

    if (fields.status !== undefined) {
      if (!SANCTIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown sanctions status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SANCTIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw sanctionsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SanctionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, sanctionsId, {
        incidentId: fields.incidentId,
        sanctionType: fields.sanctionType,
        proposedAmount: fields.proposedAmount,
        currency: fields.currency,
        status: fields.status,
      });
      if (!row) {
        throw sanctionsNotFound(sanctionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "sanctions",
        sanctionsId,
        correlationId,
      );
      const mapped = toSanctions(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createSanctionsEvent(
            fields.status as keyof typeof sanctionsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createSanctionsEvent(
          "updated",
          { sanctionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toSanctions(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    sanctionsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      sanctionsId,
      "approved",
      correlationId,
    );
  }
  /** reject -> waived (sanction not imposed) */
  async reject(
    clubId: string,
    actorId: string | undefined,
    sanctionsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      sanctionsId,
      "waived",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    sanctionsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, sanctionsId);
    if (!existing) {
      throw sanctionsNotFound(sanctionsId);
    }
    if (
      !isValidTransition(
        SANCTIONS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw sanctionsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SanctionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, sanctionsId, {
        status: targetStatus,
      });
      if (!row) {
        throw sanctionsNotFound(sanctionsId);
      }

      await outbox.append(
        createSanctionsEvent(
          targetStatus as keyof typeof sanctionsEventNames,
          toSanctions(row),
          domainEventMeta(
            clubId,
            actorId,
            "sanctions",
            sanctionsId,
            correlationId,
          ),
        ),
      );

      if (targetStatus === "approved" || targetStatus === "waived") {
        await resolveDomainApproval(tx, {
          clubId,
          sourceModule: "discipline",
          sourceRef: `sanction:${sanctionsId}`,
          decision: targetStatus === "approved" ? "approved" : "rejected",
          actorUserId: actorId,
        });
      }
      return row;
    });

    return toSanctions(updated);
  }

}

export async function getSanctionsService(): Promise<SanctionsService> {
  return new SanctionsService(await getDatabaseClient());
}
