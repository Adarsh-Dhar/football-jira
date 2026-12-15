import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ExemptionsRepository,
  toExemptions,
} from "../repositories/exemptions.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  exemptionsNotFound,
  exemptionsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createExemptionsEvent, exemptionsEventNames } from "../events/index.ts";
import {
  requestDomainApproval,
  resolveDomainApproval,
} from "../../../shared/operations/index.ts";
import {
  EXEMPTIONS_STATUSES,
  EXEMPTIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ExemptionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateExemptionsInput {
  playerId?: string;
  sanctionId?: string;
  reason: string;
}

export interface UpdateExemptionsInput {
  playerId?: string;
  sanctionId?: string;
  reason?: string;
  status?: string;
}


export class ExemptionsService {
  private readonly repo: ExemptionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ExemptionsRepository(db);
  }

  async list(clubId: string, query: ExemptionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !EXEMPTIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown exemptions status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toExemptions), total, page, limit);
  }

  async get(clubId: string, exemptionsId: string) {
    const row = await this.repo.findById(clubId, exemptionsId);
    if (!row) {
      throw exemptionsNotFound(exemptionsId);
    }
    return toExemptions(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateExemptionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ExemptionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        sanctionId: input.sanctionId,
        reason: input.reason,
      });

      await outbox.append(
        createExemptionsEvent(
          "created",
          toExemptions(row),
          domainEventMeta(clubId, actorId, "exemptions", row.id, correlationId),
        ),
      );

      // Exemptions are raised as 'requested' and need sign-off.
      await requestDomainApproval(tx, {
        clubId,
        title: `Fine exemption request`,
        description: input.reason,
        payload: {
          playerId: input.playerId ?? null,
          sanctionId: input.sanctionId ?? null,
        },
        sourceModule: "discipline",
        sourceRef: `exemption:${row.id}`,
        requestedByUserId: actorId,
      });
      return row;
    });

    return toExemptions(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    exemptionsId: string,
    fields: UpdateExemptionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, exemptionsId);
    if (!existing) {
      throw exemptionsNotFound(exemptionsId);
    }

    if (fields.status !== undefined) {
      if (!EXEMPTIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown exemptions status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          EXEMPTIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw exemptionsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ExemptionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, exemptionsId, {
        playerId: fields.playerId,
        sanctionId: fields.sanctionId,
        reason: fields.reason,
        status: fields.status,
      });
      if (!row) {
        throw exemptionsNotFound(exemptionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "exemptions",
        exemptionsId,
        correlationId,
      );
      const mapped = toExemptions(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createExemptionsEvent(
            fields.status as keyof typeof exemptionsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createExemptionsEvent(
          "updated",
          { exemptionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toExemptions(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    exemptionsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      exemptionsId,
      "approved",
      correlationId,
    );
  }
  /** reject -> rejected */
  async reject(
    clubId: string,
    actorId: string | undefined,
    exemptionsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      exemptionsId,
      "rejected",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    exemptionsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, exemptionsId);
    if (!existing) {
      throw exemptionsNotFound(exemptionsId);
    }
    if (
      !isValidTransition(
        EXEMPTIONS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw exemptionsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ExemptionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, exemptionsId, {
        status: targetStatus,
      });
      if (!row) {
        throw exemptionsNotFound(exemptionsId);
      }

      await outbox.append(
        createExemptionsEvent(
          targetStatus as keyof typeof exemptionsEventNames,
          toExemptions(row),
          domainEventMeta(
            clubId,
            actorId,
            "exemptions",
            exemptionsId,
            correlationId,
          ),
        ),
      );

      if (targetStatus === "approved" || targetStatus === "rejected") {
        await resolveDomainApproval(tx, {
          clubId,
          sourceModule: "discipline",
          sourceRef: `exemption:${exemptionsId}`,
          decision: targetStatus,
          actorUserId: actorId,
        });
      }
      return row;
    });

    return toExemptions(updated);
  }

}

export async function getExemptionsService(): Promise<ExemptionsService> {
  return new ExemptionsService(await getDatabaseClient());
}
