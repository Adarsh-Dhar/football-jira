import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TrainingRestrictionRepository,
  toTrainingRestriction,
  InjuryRepository,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  injuryNotFound,
  invalidInput,
  trainingRestrictionInvalidTransition,
  trainingRestrictionNotFound
} from "../errors/index.ts";
import { createTrainingRestrictionEvent } from "../events/index.ts";
import {
  TRAINING_RESTRICTION_STATUSES,
  TRAINING_RESTRICTION_STATUS_TRANSITIONS,
  domainEventMeta,
    paginatedResult,
} from "../utils/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";

export interface TrainingRestrictionListQuery {
  status?: string;
  playerId?: string;
  injuryId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateTrainingRestrictionInput {
  playerId: string;
  injuryId?: string | null;
  permittedActivity: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
}

export interface UpdateTrainingRestrictionInput {
  playerId?: string | null;
  injuryId?: string | null;
  permittedActivity?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status?: string | null;
}

export class TrainingRestrictionService {
  private readonly trainingRestrictions: TrainingRestrictionRepository;
  private readonly injuries: InjuryRepository;
  constructor(private readonly db: SqlClient) {
    this.trainingRestrictions = new TrainingRestrictionRepository(db);
    this.injuries = new InjuryRepository(db);
  }

  async list(clubId: string, query: TrainingRestrictionListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TRAINING_RESTRICTION_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown trainingRestriction status: ${query.status}`);
    }
    const { rows, total } = await this.trainingRestrictions.list(clubId, {
      status: query.status, playerId: query.playerId, injuryId: query.injuryId, page, limit,
    });

    return paginatedResult(rows.map(toTrainingRestriction), total, page, limit);
  }

  async get(clubId: string, trainingRestrictionId: string) {
    const row = await this.trainingRestrictions.findById(clubId, trainingRestrictionId);
    if (!row) {
      throw trainingRestrictionNotFound(trainingRestrictionId);
    }
    return toTrainingRestriction(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTrainingRestrictionInput,
    correlationId?: string,
  ) {
    return withTransaction(this.db, async (tx) => {
      const trainingRestrictions = new TrainingRestrictionRepository(tx);
      const injuries = new InjuryRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      if (input.injuryId) {
        const injury = await injuries.findById(clubId, input.injuryId);
        if (!injury) {
          throw injuryNotFound(input.injuryId);
        }
      }
      await acquireEligibilityLocks(tx, clubId, [input.playerId]);
      const trainingRestriction = await trainingRestrictions.create({
        clubId,
        playerId: input.playerId,
        injuryId: input.injuryId,
        permittedActivity: input.permittedActivity,
        effectiveFrom: input.effectiveFrom,
        effectiveTo: input.effectiveTo
      });

      await outbox.append(
        createTrainingRestrictionEvent(
          "created",
          toTrainingRestriction(trainingRestriction),
          domainEventMeta(clubId, actorId, "trainingRestriction", trainingRestriction.id, correlationId),
        ),
      );
      return toTrainingRestriction(trainingRestriction);
    });
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    trainingRestrictionId: string,
    fields: UpdateTrainingRestrictionInput,
  ) {
    const existing = await this.trainingRestrictions.findById(clubId, trainingRestrictionId);
    if (!existing) {
      throw trainingRestrictionNotFound(trainingRestrictionId);
    }

    const currentTransitions = TRAINING_RESTRICTION_STATUS_TRANSITIONS[existing.status];
    if ((!currentTransitions || currentTransitions.length === 0) &&
        Object.values(fields).some((v) => v !== undefined)) {
      throw trainingRestrictionInvalidTransition({ reason: "Record is in a terminal state" });
    }
    if (fields.status !== undefined && fields.status !== null) {
      if (!TRAINING_RESTRICTION_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown trainingRestriction status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        const allowed = TRAINING_RESTRICTION_STATUS_TRANSITIONS[existing.status];
        if (!allowed || !allowed.includes(fields.status as never)) {
          throw trainingRestrictionInvalidTransition({ from: existing.status, to: fields.status });
        }
      }
    } else if (Object.keys(fields).length === 0 ||
        (fields.status === undefined && false)) {
      // no-op handled below
    }
    return withTransaction(this.db, async (tx) => {
      const trainingRestrictions = new TrainingRestrictionRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [
        existing.player_id,
        fields.playerId,
      ]);

      const updated = await trainingRestrictions.update(clubId, trainingRestrictionId, {
        playerId: fields.playerId,
        injuryId: fields.injuryId,
        permittedActivity: fields.permittedActivity,
        effectiveFrom: fields.effectiveFrom,
        effectiveTo: fields.effectiveTo,
        status: fields.status
      });
      if (!updated) {
        throw trainingRestrictionNotFound(trainingRestrictionId);
      }

      const meta = domainEventMeta(clubId, actorId, "trainingRestriction", trainingRestrictionId);
      if (fields.status === "lifted" && existing.status !== "lifted") {
        await outbox.append(
          createTrainingRestrictionEvent("lifted", toTrainingRestriction(updated), meta),
        );
        return toTrainingRestriction(updated);
      }
      await outbox.append(
        createTrainingRestrictionEvent(
          "updated",
          { trainingRestrictionId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return toTrainingRestriction(updated);
    });
  }

}

export async function getTrainingRestrictionService(): Promise<TrainingRestrictionService> {
  return new TrainingRestrictionService(await getDatabaseClient());
}
