import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ReturnToTrainingRepository,
  toReturnToTraining,
  InjuryRepository,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  invalidInput,
  returnToTrainingInjuryNotFound,
  returnToTrainingInvalidTransition,
  returnToTrainingNotFound
} from "../errors/index.ts";
import { createReturnToTrainingEvent } from "../events/index.ts";
import {
  RETURN_TO_TRAINING_STATUSES,
  RETURN_TO_TRAINING_STATUS_TRANSITIONS,
  domainEventMeta,
    paginatedResult,
} from "../utils/index.ts";

export interface ReturnToTrainingListQuery {
  status?: string;
  injuryId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateReturnToTrainingInput {
  injuryId: string;
  stage: string;
  plannedOn?: string | null;
}

export interface UpdateReturnToTrainingInput {
  injuryId?: string | null;
  stage?: string | null;
  plannedOn?: string | null;
  status?: string | null;
}

export class ReturnToTrainingService {
  private readonly returnToTrainings: ReturnToTrainingRepository;
  private readonly injuries: InjuryRepository;
  constructor(private readonly db: SqlClient) {
    this.returnToTrainings = new ReturnToTrainingRepository(db);
    this.injuries = new InjuryRepository(db);
  }

  async list(clubId: string, query: ReturnToTrainingListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !RETURN_TO_TRAINING_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown returnToTraining status: ${query.status}`);
    }
    const { rows, total } = await this.returnToTrainings.list(clubId, {
      status: query.status, injuryId: query.injuryId, page, limit,
    });

    return paginatedResult(rows.map(toReturnToTraining), total, page, limit);
  }

  async get(clubId: string, returnToTrainingId: string) {
    const row = await this.returnToTrainings.findById(clubId, returnToTrainingId);
    if (!row) {
      throw returnToTrainingNotFound(returnToTrainingId);
    }
    return toReturnToTraining(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateReturnToTrainingInput,
    correlationId?: string,
  ) {
    const injury = await this.injuries.findById(clubId, input.injuryId);
    if (!injury) {
      throw returnToTrainingInjuryNotFound(input.injuryId);
    }
    const returnToTraining = await this.returnToTrainings.create({
      clubId,
      injuryId: input.injuryId,
      stage: input.stage,
      plannedOn: input.plannedOn
    });

    await new EventOutboxWriter(this.db).append(
      createReturnToTrainingEvent(
        "created",
        toReturnToTraining(returnToTraining),
        domainEventMeta(clubId, actorId, "returnToTraining", returnToTraining.id, correlationId),
      ),
    );
    return toReturnToTraining(returnToTraining);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    returnToTrainingId: string,
    fields: UpdateReturnToTrainingInput,
  ) {
    const existing = await this.returnToTrainings.findById(clubId, returnToTrainingId);
    if (!existing) {
      throw returnToTrainingNotFound(returnToTrainingId);
    }

    const currentTransitions = RETURN_TO_TRAINING_STATUS_TRANSITIONS[existing.status];
    if ((!currentTransitions || currentTransitions.length === 0) &&
        Object.values(fields).some((v) => v !== undefined)) {
      throw returnToTrainingInvalidTransition({ reason: "Record is in a terminal state" });
    }
    if (fields.status !== undefined && fields.status !== null) {
      if (!RETURN_TO_TRAINING_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown returnToTraining status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        const allowed = RETURN_TO_TRAINING_STATUS_TRANSITIONS[existing.status];
        if (!allowed || !allowed.includes(fields.status as never)) {
          throw returnToTrainingInvalidTransition({ from: existing.status, to: fields.status });
        }
      }
    } else if (Object.keys(fields).length === 0 ||
        (fields.status === undefined && false)) {
      // no-op handled below
    }
    const updated = await this.returnToTrainings.update(clubId, returnToTrainingId, {
      injuryId: fields.injuryId,
      stage: fields.stage,
      plannedOn: fields.plannedOn,
      status: fields.status
    });
    if (!updated) {
      throw returnToTrainingNotFound(returnToTrainingId);
    }

    const meta = domainEventMeta(clubId, actorId, "returnToTraining", returnToTrainingId);
    const outbox = new EventOutboxWriter(this.db);
    if (fields.status === "in_progress" && existing.status !== "in_progress") {
      await outbox.append(
        createReturnToTrainingEvent("stageStarted", toReturnToTraining(updated), meta),
      );
      return toReturnToTraining(updated);
    }
    if (fields.status === "completed" && existing.status !== "completed") {
      await outbox.append(
        createReturnToTrainingEvent("completed", toReturnToTraining(updated), meta),
      );
      return toReturnToTraining(updated);
    }
    await outbox.append(
      createReturnToTrainingEvent(
        "updated",
        { returnToTrainingId, changes: Object.keys(fields) },
        meta,
      ),
    );

    return toReturnToTraining(updated);
  }

}

export async function getReturnToTrainingService(): Promise<ReturnToTrainingService> {
  return new ReturnToTrainingService(await getDatabaseClient());
}
