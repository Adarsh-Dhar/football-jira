import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  TrainingGroupRepository,
  toTrainingGroup,
} from "../repositories/training-group.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  trainingGroupNotFound,
  trainingGroupInvalidStatus,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createTrainingGroupEvent } from "../events/index.ts";
import {
  TRAINING_GROUP_STATUSES,
  TRAINING_GROUP_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface TrainingGroupListQuery {
  status?: string;
  coachId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateTrainingGroupInput {
  name: string;
  coachId?: string;
  description?: string;
}

export interface UpdateTrainingGroupInput {
  name?: string;
  coachId?: string | null;
  description?: string | null;
  status?: string;
}

export class TrainingGroupService {
  private readonly groups: TrainingGroupRepository;

  constructor(private readonly db: SqlClient) {
    this.groups = new TrainingGroupRepository(db);
  }

  async list(clubId: string, query: TrainingGroupListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !TRAINING_GROUP_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown training group status: ${query.status}`);
    }

    const { rows, total } = await this.groups.list(clubId, {
      status: query.status,
      coachId: query.coachId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toTrainingGroup), total, page, limit);
  }

  async get(clubId: string, groupId: string) {
    const row = await this.groups.findById(clubId, groupId);
    if (!row) {
      throw trainingGroupNotFound(groupId);
    }
    return toTrainingGroup(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateTrainingGroupInput,
    correlationId?: string,
  ) {
    const group = await this.groups.create({
      clubId,
      name: input.name,
      coachId: input.coachId,
      description: input.description,
    });

    await new EventOutboxWriter(this.db).append(
      createTrainingGroupEvent(
        "created",
        toTrainingGroup(group),
        domainEventMeta(clubId, actorId, "training_group", group.id, correlationId),
      ),
    );

    return toTrainingGroup(group);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    groupId: string,
    fields: UpdateTrainingGroupInput,
  ) {
    const existing = await this.groups.findById(clubId, groupId);
    if (!existing) {
      throw trainingGroupNotFound(groupId);
    }

    if (fields.status !== undefined) {
      if (!TRAINING_GROUP_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown training group status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(TRAINING_GROUP_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw trainingGroupInvalidStatus({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.groups.update(clubId, groupId, {
      name: fields.name,
      coachId: fields.coachId,
      description: fields.description,
      status: fields.status,
    });
    if (!updated) {
      throw trainingGroupNotFound(groupId);
    }

    const meta = domainEventMeta(clubId, actorId, "training_group", groupId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "archived" && existing.status !== "archived") {
      await outbox.append(
        createTrainingGroupEvent("archived", toTrainingGroup(updated), meta),
      );
    } else if (fields.status === "active" && existing.status === "archived") {
      await outbox.append(
        createTrainingGroupEvent("reactivated", toTrainingGroup(updated), meta),
      );
    } else {
      await outbox.append(
        createTrainingGroupEvent(
          "updated",
          { groupId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toTrainingGroup(updated);
  }
}

export async function getTrainingGroupService(): Promise<TrainingGroupService> {
  return new TrainingGroupService(await getDatabaseClient());
}
