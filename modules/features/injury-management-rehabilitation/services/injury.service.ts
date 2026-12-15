import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  InjuryRepository,
  toInjury,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  injuryInvalidTransition,
  injuryNotFound,
  invalidInput
} from "../errors/index.ts";
import { createInjuryEvent } from "../events/index.ts";
import {
  assertSquadPlayerExists,
  DomainReferenceError,
} from "../../../shared/domain-references/index.ts";
import {
  INJURY_STATUSES,
  INJURY_STATUS_TRANSITIONS,
  domainEventMeta,
    paginatedResult,
} from "../utils/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";

export interface InjuryListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateInjuryInput {
  playerId: string;
  occurredOn: string;
  location?: string | null;
  classificationRef?: string | null;
}

export interface UpdateInjuryInput {
  playerId?: string | null;
  occurredOn?: string | null;
  location?: string | null;
  classificationRef?: string | null;
  status?: string | null;
}

export class InjuryService {
  private readonly injuries: InjuryRepository;
  constructor(private readonly db: SqlClient) {
    this.injuries = new InjuryRepository(db);
  }

  async list(clubId: string, query: InjuryListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !INJURY_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown injury status: ${query.status}`);
    }
    const { rows, total } = await this.injuries.list(clubId, {
      status: query.status, page, limit,
    });

    return paginatedResult(rows.map(toInjury), total, page, limit);
  }

  async get(clubId: string, injuryId: string) {
    const row = await this.injuries.findById(clubId, injuryId);
    if (!row) {
      throw injuryNotFound(injuryId);
    }
    return toInjury(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateInjuryInput,
    correlationId?: string,
  ) {
    try {
      await assertSquadPlayerExists(this.db, clubId, input.playerId);
    } catch (error) {
      if (error instanceof DomainReferenceError) {
        throw invalidInput(error.message);
      }
      throw error;
    }

    // The injury row and its outbox event commit together under the
    // per-player eligibility lock, so a selection writer can never
    // observe an injury-free player between check and write.
    return withTransaction(this.db, async (tx) => {
      const injuries = new InjuryRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      await acquireEligibilityLocks(tx, clubId, [input.playerId]);
      const injury = await injuries.create({
        clubId,
        playerId: input.playerId,
        occurredOn: input.occurredOn,
        location: input.location,
        classificationRef: input.classificationRef
      });

      await outbox.append(
        createInjuryEvent(
          "created",
          toInjury(injury),
          domainEventMeta(clubId, actorId, "injury", injury.id, correlationId),
        ),
      );
      return toInjury(injury);
    });
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    injuryId: string,
    fields: UpdateInjuryInput,
  ) {
    const existing = await this.injuries.findById(clubId, injuryId);
    if (!existing) {
      throw injuryNotFound(injuryId);
    }

    if (fields.playerId) {
      try {
        await assertSquadPlayerExists(this.db, clubId, fields.playerId);
      } catch (error) {
        if (error instanceof DomainReferenceError) {
          throw invalidInput(error.message);
        }
        throw error;
      }
    }

    const currentTransitions = INJURY_STATUS_TRANSITIONS[existing.status];
    if ((!currentTransitions || currentTransitions.length === 0) &&
        Object.values(fields).some((v) => v !== undefined)) {
      throw injuryInvalidTransition({ reason: "Record is in a terminal state" });
    }
    if (fields.status !== undefined && fields.status !== null) {
      if (!INJURY_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown injury status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        const allowed = INJURY_STATUS_TRANSITIONS[existing.status];
        if (!allowed || !allowed.includes(fields.status as never)) {
          throw injuryInvalidTransition({ from: existing.status, to: fields.status });
        }
      }
    } else if (Object.keys(fields).length === 0 ||
        (fields.status === undefined && false)) {
      // no-op handled below
    }
    return withTransaction(this.db, async (tx) => {
      const injuries = new InjuryRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [
        existing.player_id,
        fields.playerId,
      ]);

      const updated = await injuries.update(clubId, injuryId, {
        playerId: fields.playerId,
        occurredOn: fields.occurredOn,
        location: fields.location,
        classificationRef: fields.classificationRef,
        status: fields.status
      });
      if (!updated) {
        throw injuryNotFound(injuryId);
      }

      const meta = domainEventMeta(clubId, actorId, "injury", injuryId);
      if (fields.status === "recovered" && existing.status !== "recovered") {
        await outbox.append(
          createInjuryEvent("recovered", toInjury(updated), meta),
        );
        return toInjury(updated);
      }
      await outbox.append(
        createInjuryEvent(
          "updated",
          { injuryId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return toInjury(updated);
    });
  }

}

export async function getInjuryService(): Promise<InjuryService> {
  return new InjuryService(await getDatabaseClient());
}
