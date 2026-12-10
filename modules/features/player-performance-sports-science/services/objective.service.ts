import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ObjectiveRepository,
  toObjective,
} from "../repositories/objective.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  objectiveNotFound,
  objectiveInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createObjectiveEvent } from "../events/index.ts";
import {
  OBJECTIVE_STATUSES,
  OBJECTIVE_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ObjectiveListQuery {
  status?: string;
  playerId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateObjectiveInput {
  playerId: string;
  title: string;
  reviewOn?: string;
}

export interface UpdateObjectiveInput {
  playerId?: string;
  title?: string;
  reviewOn?: string;
  status?: string;
}

export class ObjectiveService {
  private readonly objectives: ObjectiveRepository;

  constructor(private readonly db: SqlClient) {
    this.objectives = new ObjectiveRepository(db);
  }

  async list(clubId: string, query: ObjectiveListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !OBJECTIVE_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown objective status: ${query.status}`);
    }

    const { rows, total } = await this.objectives.list(clubId, {
      status: query.status,
      playerId: query.playerId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toObjective), total, page, limit);
  }

  async get(clubId: string, objectiveId: string) {
    const row = await this.objectives.findById(clubId, objectiveId);
    if (!row) {
      throw objectiveNotFound(objectiveId);
    }
    return toObjective(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateObjectiveInput,
    correlationId?: string,
  ) {
    const objective = await this.objectives.create({
      clubId,
      playerId: input.playerId,
      title: input.title,
      reviewOn: input.reviewOn,
    });

    await new EventOutboxWriter(this.db).append(
      createObjectiveEvent(
        "created",
        toObjective(objective),
        domainEventMeta(clubId, actorId, "objective", objective.id, correlationId),
      ),
    );

    return toObjective(objective);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    objectiveId: string,
    fields: UpdateObjectiveInput,
  ) {
    const existing = await this.objectives.findById(clubId, objectiveId);
    if (!existing) {
      throw objectiveNotFound(objectiveId);
    }

    if (existing.status !== "active") {
      throw objectiveInvalidTransition({
        reason: "Only active objectives can be modified",
      });
    }

    if (fields.status !== undefined) {
      if (!OBJECTIVE_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown objective status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(OBJECTIVE_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw objectiveInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.objectives.update(clubId, objectiveId, {
      playerId: fields.playerId,
      title: fields.title,
      reviewOn: fields.reviewOn,
      status: fields.status,
    });
    if (!updated) {
      throw objectiveNotFound(objectiveId);
    }

    const fromStatus: string = existing.status;
    const meta = domainEventMeta(clubId, actorId, "objective", objectiveId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "achieved" && fromStatus !== "achieved") {
      await outbox.append(
        createObjectiveEvent("achieved", toObjective(updated), meta),
      );
    } else if (fields.status === "dropped" && fromStatus !== "dropped") {
      await outbox.append(
        createObjectiveEvent("dropped", toObjective(updated), meta),
      );
    } else {
      await outbox.append(
        createObjectiveEvent(
          "updated",
          { objectiveId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toObjective(updated);
  }
}

export async function getObjectiveService(): Promise<ObjectiveService> {
  return new ObjectiveService(await getDatabaseClient());
}
