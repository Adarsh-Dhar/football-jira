import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DevelopmentObjectiveRepository,
  toDevelopmentObjective,
} from "../repositories/development-objective.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  developmentObjectiveNotFound,
  developmentObjectiveInvalidStatus,
  developmentObjectiveInvalidDate,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDevelopmentObjectiveEvent } from "../events/index.ts";
import {
  DEVELOPMENT_OBJECTIVE_STATUSES,
  DEVELOPMENT_OBJECTIVE_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidDateString,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DevelopmentObjectiveListQuery {
  status?: string;
  playerId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateDevelopmentObjectiveInput {
  playerId: string;
  objective: string;
  reviewOn?: string;
}

export interface UpdateDevelopmentObjectiveInput {
  playerId?: string;
  objective?: string;
  reviewOn?: string | null;
  status?: string;
}

export class DevelopmentObjectiveService {
  private readonly objectives: DevelopmentObjectiveRepository;

  constructor(private readonly db: SqlClient) {
    this.objectives = new DevelopmentObjectiveRepository(db);
  }

  async list(clubId: string, query: DevelopmentObjectiveListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DEVELOPMENT_OBJECTIVE_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown development objective status: ${query.status}`);
    }

    const { rows, total } = await this.objectives.list(clubId, {
      status: query.status,
      playerId: query.playerId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDevelopmentObjective), total, page, limit);
  }

  async get(clubId: string, objectiveId: string) {
    const row = await this.objectives.findById(clubId, objectiveId);
    if (!row) {
      throw developmentObjectiveNotFound(objectiveId);
    }
    return toDevelopmentObjective(row);
  }

  private assertValidReviewOn(reviewOn: string | null | undefined) {
    if (reviewOn !== undefined && reviewOn !== null && !isValidDateString(reviewOn)) {
      throw developmentObjectiveInvalidDate({ reviewOn });
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDevelopmentObjectiveInput,
    correlationId?: string,
  ) {
    this.assertValidReviewOn(input.reviewOn);

    const objective = await this.objectives.create({
      clubId,
      playerId: input.playerId,
      objective: input.objective,
      reviewOn: input.reviewOn,
    });

    await new EventOutboxWriter(this.db).append(
      createDevelopmentObjectiveEvent(
        "created",
        toDevelopmentObjective(objective),
        domainEventMeta(clubId, actorId, "development_objective", objective.id, correlationId),
      ),
    );

    return toDevelopmentObjective(objective);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    objectiveId: string,
    fields: UpdateDevelopmentObjectiveInput,
  ) {
    const existing = await this.objectives.findById(clubId, objectiveId);
    if (!existing) {
      throw developmentObjectiveNotFound(objectiveId);
    }

    this.assertValidReviewOn(fields.reviewOn);

    if (fields.status !== undefined) {
      if (!DEVELOPMENT_OBJECTIVE_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown development objective status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(DEVELOPMENT_OBJECTIVE_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw developmentObjectiveInvalidStatus({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.objectives.update(clubId, objectiveId, {
      playerId: fields.playerId,
      objective: fields.objective,
      reviewOn: fields.reviewOn,
      status: fields.status,
    });
    if (!updated) {
      throw developmentObjectiveNotFound(objectiveId);
    }

    const meta = domainEventMeta(clubId, actorId, "development_objective", objectiveId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "achieved" && existing.status !== "achieved") {
      await outbox.append(
        createDevelopmentObjectiveEvent("achieved", toDevelopmentObjective(updated), meta),
      );
    } else if (fields.status === "dropped" && existing.status !== "dropped") {
      await outbox.append(
        createDevelopmentObjectiveEvent("dropped", toDevelopmentObjective(updated), meta),
      );
    } else {
      await outbox.append(
        createDevelopmentObjectiveEvent(
          "updated",
          { objectiveId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toDevelopmentObjective(updated);
  }
}

export async function getDevelopmentObjectiveService(): Promise<DevelopmentObjectiveService> {
  return new DevelopmentObjectiveService(await getDatabaseClient());
}
