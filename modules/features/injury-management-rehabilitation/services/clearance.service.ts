import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ClearanceRepository,
  toClearance,
  InjuryRepository,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  clearanceApprovalRequired,
  clearanceDuplicate,
  clearanceInjuryNotFound,
  clearanceInvalidTransition,
  clearanceNotFound,
  invalidInput
} from "../errors/index.ts";
import { createClearanceEvent } from "../events/index.ts";
import {
  CLEARANCE_STATUSES,
  CLEARANCE_STATUS_TRANSITIONS,
  domainEventMeta,
    paginatedResult,
  todayIsoDate,
} from "../utils/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";

export interface ClearanceListQuery {
  status?: string;
  injuryId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateClearanceInput {
  injuryId: string;
  playerId: string;
  clearedOn?: string | null;
}

export interface UpdateClearanceInput {
  injuryId?: string | null;
  playerId?: string | null;
  clearedOn?: string | null;
}

export class ClearanceService {
  private readonly clearances: ClearanceRepository;
  private readonly injuries: InjuryRepository;
  constructor(private readonly db: SqlClient) {
    this.clearances = new ClearanceRepository(db);
    this.injuries = new InjuryRepository(db);
  }

  async list(clubId: string, query: ClearanceListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !CLEARANCE_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown clearance status: ${query.status}`);
    }
    const { rows, total } = await this.clearances.list(clubId, {
      status: query.status, injuryId: query.injuryId, page, limit,
    });

    return paginatedResult(rows.map(toClearance), total, page, limit);
  }

  async get(clubId: string, clearanceId: string) {
    const row = await this.clearances.findById(clubId, clearanceId);
    if (!row) {
      throw clearanceNotFound(clearanceId);
    }
    return toClearance(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateClearanceInput,
    correlationId?: string,
  ) {
    // Validation reads, the insert and the outbox event share one
    // transaction under the per-player eligibility lock.
    return withTransaction(this.db, async (tx) => {
      const clearances = new ClearanceRepository(tx);
      const injuries = new InjuryRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const injury = await injuries.findById(clubId, input.injuryId);
      if (!injury) {
        throw clearanceInjuryNotFound(input.injuryId);
      }
      if (injury.player_id !== input.playerId && String(injury.player_id) !== input.playerId) {
        throw invalidInput("playerId does not match the injury's player", {
          injuryId: input.injuryId,
          playerId: input.playerId,
        });
      }
      await acquireEligibilityLocks(tx, clubId, [
        injury.player_id,
        input.playerId,
      ]);
      const existing = await clearances.list(clubId, {
        injuryId: input.injuryId,
        status: "pending",
        page: 1,
        limit: 1,
      });
      if (existing.rows.length > 0) {
        throw clearanceDuplicate({ injuryId: input.injuryId });
      }
      const clearance = await clearances.create({
        clubId,
        injuryId: input.injuryId,
        playerId: input.playerId,
        clearedOn: input.clearedOn
      });

      await outbox.append(
        createClearanceEvent(
          "created",
          toClearance(clearance),
          domainEventMeta(clubId, actorId, "clearance", clearance.id, correlationId),
        ),
      );
      return toClearance(clearance);
    });
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    clearanceId: string,
    fields: UpdateClearanceInput,
  ) {
    const existing = await this.clearances.findById(clubId, clearanceId);
    if (!existing) {
      throw clearanceNotFound(clearanceId);
    }

    if (existing.status !== "pending") {
      throw clearanceInvalidTransition({ reason: "Decided clearances cannot be modified" });
    }
    return withTransaction(this.db, async (tx) => {
      const clearances = new ClearanceRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [
        existing.player_id,
        fields.playerId,
      ]);

      const updated = await clearances.update(clubId, clearanceId, {
        injuryId: fields.injuryId,
        playerId: fields.playerId,
        clearedOn: fields.clearedOn
      });
      if (!updated) {
        throw clearanceNotFound(clearanceId);
      }

      const meta = domainEventMeta(clubId, actorId, "clearance", clearanceId);
      await outbox.append(
        createClearanceEvent(
          "updated",
          { clearanceId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return toClearance(updated);
    });
  }

  async approve(
    clubId: string,
    actorId: string | undefined,
    clearanceId: string,
    correlationId?: string,
  ) {
    const existing = await this.clearances.findById(clubId, clearanceId);
    if (!existing) {
      throw clearanceNotFound(clearanceId);
    }
    if (existing.status !== "pending") {
      throw clearanceInvalidTransition({
        from: existing.status,
        to: "cleared",
      });
    }

    return withTransaction(this.db, async (tx) => {
      const clearances = new ClearanceRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [existing.player_id]);

      const updated = await clearances.update(clubId, clearanceId, {
        status: "cleared",
        clearedOn: existing.cleared_on ? undefined : todayIsoDate(),
      });
      if (!updated) {
        throw clearanceNotFound(clearanceId);
      }

      await outbox.append(
        createClearanceEvent(
          "approved",
          toClearance(updated),
          domainEventMeta(clubId, actorId, "clearance", clearanceId, correlationId),
        ),
      );

      return toClearance(updated);
    });
  }

  async reject(
    clubId: string,
    actorId: string | undefined,
    clearanceId: string,
    correlationId?: string,
  ) {
    const existing = await this.clearances.findById(clubId, clearanceId);
    if (!existing) {
      throw clearanceNotFound(clearanceId);
    }
    if (existing.status !== "pending") {
      throw clearanceInvalidTransition({
        from: existing.status,
        to: "withheld",
      });
    }

    return withTransaction(this.db, async (tx) => {
      const clearances = new ClearanceRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [existing.player_id]);

      const updated = await clearances.update(clubId, clearanceId, {
        status: "withheld",
      });
      if (!updated) {
        throw clearanceNotFound(clearanceId);
      }

      await outbox.append(
        createClearanceEvent(
          "rejected",
          toClearance(updated),
          domainEventMeta(clubId, actorId, "clearance", clearanceId, correlationId),
        ),
      );

      return toClearance(updated);
    });
  }

}

export async function getClearanceService(): Promise<ClearanceService> {
  return new ClearanceService(await getDatabaseClient());
}
