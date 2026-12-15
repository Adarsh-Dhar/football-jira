import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  InternalRestrictionRepository,
  toInternalRestriction,
} from "../repositories/internal-restriction.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  internalRestrictionNotFound,
  internalRestrictionInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createInternalRestrictionEvent } from "../events/index.ts";
import {
  INTERNAL_RESTRICTION_STATUS_TRANSITIONS,
  INTERNAL_RESTRICTION_APPROVAL_STATUSES,
  domainEventMeta,
  isValidTransition,
  nowIso,
  paginatedResult,
} from "../utils/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";

export interface InternalRestrictionListQuery {
  playerId?: string;
  status?: string;
  approvalStatus?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateInternalRestrictionInput {
  playerId: string;
  restrictionType: string;
  reason?: string;
  startsOn?: string;
  endsOn?: string;
}

export interface UpdateInternalRestrictionInput {
  playerId?: string;
  restrictionType?: string;
  reason?: string;
  startsOn?: string;
  endsOn?: string;
  status?: string;
}

/**
 * Club-imposed restrictions are deliberately separate from
 * official competition suspensions: they always start with
 * approval_status 'pending' and only affect eligibility once
 * an approver signs them off.
 */
export class InternalRestrictionService {
  private readonly restrictions: InternalRestrictionRepository;

  constructor(private readonly db: SqlClient) {
    this.restrictions = new InternalRestrictionRepository(db);
  }

  private assertApprovalStatus(status: string) {
    if (
      !INTERNAL_RESTRICTION_APPROVAL_STATUSES.includes(
        status as (typeof INTERNAL_RESTRICTION_APPROVAL_STATUSES)[number],
      )
    ) {
      throw invalidInput(
        `Unknown approval status: ${status}`,
      );
    }
  }

  async list(clubId: string, query: InternalRestrictionListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status) {
      if (
        !["active", "lifted"].includes(query.status)
      ) {
        throw invalidInput(
          `Unknown restriction status: ${query.status}`,
        );
      }
    }
    if (query.approvalStatus) {
      this.assertApprovalStatus(query.approvalStatus);
    }

    const { rows, total } = await this.restrictions.list(clubId, {
      playerId: query.playerId,
      status: query.status,
      approvalStatus: query.approvalStatus,
      page,
      limit,
    });

    return paginatedResult(
      rows.map(toInternalRestriction),
      total,
      page,
      limit,
    );
  }

  async get(clubId: string, restrictionId: string) {
    const row = await this.restrictions.findById(clubId, restrictionId);
    if (!row) {
      throw internalRestrictionNotFound(restrictionId);
    }
    return toInternalRestriction(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateInternalRestrictionInput,
    correlationId?: string,
  ) {
    if (input.startsOn && input.endsOn && input.endsOn < input.startsOn) {
      throw invalidInput(
        "endsOn must be on or after startsOn",
      );
    }

    const restriction = await withTransaction(this.db, async (tx) => {
      const repo = new InternalRestrictionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      await acquireEligibilityLocks(tx, clubId, [input.playerId]);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        restrictionType: input.restrictionType,
        reason: input.reason,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
      });

      await outbox.append(
        createInternalRestrictionEvent(
          "created",
          toInternalRestriction(row),
          domainEventMeta(
            clubId,
            actorId,
            "internal_restriction",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toInternalRestriction(restriction);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    restrictionId: string,
    fields: UpdateInternalRestrictionInput,
    correlationId?: string,
  ) {
    const existing = await this.restrictions.findById(
      clubId,
      restrictionId,
    );
    if (!existing) {
      throw internalRestrictionNotFound(restrictionId);
    }

    // Field edits are only allowed while the restriction is
    // still pending review; afterwards only lifting is
    // permitted through the status field.
    const editingFields =
      fields.playerId !== undefined ||
      fields.restrictionType !== undefined ||
      fields.reason !== undefined ||
      fields.startsOn !== undefined ||
      fields.endsOn !== undefined;
    if (editingFields && existing.approval_status !== "pending") {
      throw internalRestrictionInvalidTransition({
        reason: `Restriction approval is ${existing.approval_status}`,
      });
    }

    const startsOn = fields.startsOn ?? existing.starts_on;
    const endsOn = fields.endsOn ?? existing.ends_on;
    const toDate = (v: unknown) =>
      v instanceof Date
        ? v.toISOString().slice(0, 10)
        : v
          ? String(v).slice(0, 10)
          : null;
    if (toDate(startsOn) && toDate(endsOn) && toDate(endsOn)! < toDate(startsOn)!) {
      throw invalidInput("endsOn must be on or after startsOn");
    }

    if (fields.status !== undefined) {
      if (!isValidTransition(
        INTERNAL_RESTRICTION_STATUS_TRANSITIONS,
        existing.status,
        fields.status,
      ) && fields.status !== existing.status) {
        throw internalRestrictionInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
      // Only approved restrictions can be lifted.
      if (
        fields.status === "lifted" &&
        existing.approval_status !== "approved"
      ) {
        throw internalRestrictionInvalidTransition({
          reason: "Only approved restrictions can be lifted",
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new InternalRestrictionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      await acquireEligibilityLocks(tx, clubId, [
        existing.player_id,
        fields.playerId,
      ]);
      const row = await repo.update(clubId, restrictionId, {
        playerId: fields.playerId,
        restrictionType: fields.restrictionType,
        reason: fields.reason,
        startsOn: fields.startsOn,
        endsOn: fields.endsOn,
        status: fields.status,
      });
      if (!row) {
        throw internalRestrictionNotFound(restrictionId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "internal_restriction",
        restrictionId,
        correlationId,
      );
      const mapped = toInternalRestriction(row);

      if (fields.status === "lifted" && existing.status !== "lifted") {
        await outbox.append(
          createInternalRestrictionEvent("lifted", mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createInternalRestrictionEvent(
            "updated",
            { restrictionId, changes: Object.keys(fields) },
            meta,
          ),
        );
      }
      return row;
    });

    return toInternalRestriction(updated);
  }

  async approve(
    clubId: string,
    actorId: string | undefined,
    restrictionId: string,
    correlationId?: string,
  ) {
    const existing = await this.restrictions.findById(
      clubId,
      restrictionId,
    );
    if (!existing) {
      throw internalRestrictionNotFound(restrictionId);
    }
    if (existing.approval_status !== "pending") {
      throw internalRestrictionInvalidTransition({
        from: existing.approval_status,
        to: "approved",
      });
    }

    const restriction = await withTransaction(this.db, async (tx) => {
      const repo = new InternalRestrictionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      await acquireEligibilityLocks(tx, clubId, [existing.player_id]);
      const row = await repo.update(clubId, restrictionId, {
        approvalStatus: "approved",
        reviewedBy: actorId ?? null,
        reviewedAt: nowIso(),
      });
      if (!row) {
        throw internalRestrictionNotFound(restrictionId);
      }

      await outbox.append(
        createInternalRestrictionEvent(
          "approved",
          toInternalRestriction(row),
          domainEventMeta(
            clubId,
            actorId,
            "internal_restriction",
            restrictionId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toInternalRestriction(restriction);
  }

  async reject(
    clubId: string,
    actorId: string | undefined,
    restrictionId: string,
    correlationId?: string,
  ) {
    const existing = await this.restrictions.findById(
      clubId,
      restrictionId,
    );
    if (!existing) {
      throw internalRestrictionNotFound(restrictionId);
    }
    if (existing.approval_status !== "pending") {
      throw internalRestrictionInvalidTransition({
        from: existing.approval_status,
        to: "rejected",
      });
    }

    const restriction = await withTransaction(this.db, async (tx) => {
      const repo = new InternalRestrictionRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      await acquireEligibilityLocks(tx, clubId, [existing.player_id]);
      const row = await repo.update(clubId, restrictionId, {
        approvalStatus: "rejected",
        status: "lifted",
        reviewedBy: actorId ?? null,
        reviewedAt: nowIso(),
      });
      if (!row) {
        throw internalRestrictionNotFound(restrictionId);
      }

      await outbox.append(
        createInternalRestrictionEvent(
          "rejected",
          toInternalRestriction(row),
          domainEventMeta(
            clubId,
            actorId,
            "internal_restriction",
            restrictionId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toInternalRestriction(restriction);
  }
}

export async function getInternalRestrictionService(): Promise<InternalRestrictionService> {
  return new InternalRestrictionService(await getDatabaseClient());
}
