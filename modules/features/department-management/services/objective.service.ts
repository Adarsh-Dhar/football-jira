import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import {
  departmentNotFound,
  invalidInput,
  invalidObjectiveTransition,
  objectiveDepartmentArchived,
  objectiveNotFound,
} from "../errors/index.ts";
import { createObjectiveEvent } from "../events/index.ts";
import {
  ObjectiveRepository,
  toObjective,
} from "../repositories/objective.repository.ts";
import { DepartmentRepository } from "../repositories/department.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { paginationMetadata } from "../utils/index.ts";
import {
  OBJECTIVE_STATUSES,
  type ObjectiveStatus,
} from "../types/index.ts";

export interface ObjectiveListQuery {
  status?: string;
  departmentId?: string;
  overdue?: boolean;
  page?: number;
  pageSize?: number;
}

export interface CreateObjectiveInput {
  departmentId: string;
  title: string;
  dueOn?: string;
}

export interface UpdateObjectiveInput {
  departmentId?: string;
  title?: string;
  dueOn?: string | null;
  status?: string;
}

const OBJECTIVE_TRANSITIONS: Record<
  ObjectiveStatus,
  readonly ObjectiveStatus[]
> = {
  open: ["in_progress", "achieved", "dropped"],
  in_progress: ["achieved", "dropped"],
  achieved: [],
  dropped: [],
};

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "objective",
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

export class ObjectiveService {
  private readonly objectives: ObjectiveRepository;
  private readonly departments: DepartmentRepository;

  constructor(private readonly db: SqlClient) {
    this.objectives = new ObjectiveRepository(db);
    this.departments = new DepartmentRepository(db);
  }

  async list(clubId: string, query: ObjectiveListQuery) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const { rows, total } = await this.objectives.list(clubId, {
      departmentId: query.departmentId,
      status: query.status,
      overdue: query.overdue,
      page,
      limit: pageSize,
    });

    return {
      data: rows.map(toObjective),
      meta: paginationMetadata(total, page, pageSize),
    };
  }

  async get(clubId: string, objectiveId: string) {
    const row = await this.objectives.findById(clubId, objectiveId);
    if (!row) {
      throw objectiveNotFound(objectiveId);
    }
    return toObjective(row);
  }

  private async assertDepartmentUsable(
    clubId: string,
    departmentId: string,
  ): Promise<void> {
    const dept = await this.departments.findById(
      clubId,
      departmentId,
    );
    if (!dept) {
      throw departmentNotFound(departmentId);
    }
    if (dept.status !== "active") {
      throw objectiveDepartmentArchived(departmentId);
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateObjectiveInput,
    correlationId?: string,
  ) {
    await this.assertDepartmentUsable(
      clubId,
      input.departmentId,
    );

    const objective = await this.objectives.create({
      clubId,
      departmentId: input.departmentId,
      title: input.title,
      dueOn: input.dueOn,
    });

    await new EventOutboxWriter(this.db).append(
      createObjectiveEvent(
        "created",
        toObjective(objective),
        domainEventMeta(
          clubId,
          actorId,
          objective.id,
          correlationId,
        ),
      ),
    );

    return toObjective(objective);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    objectiveId: string,
    fields: UpdateObjectiveInput,
    correlationId?: string,
  ) {
    const existing = await this.objectives.findById(
      clubId,
      objectiveId,
    );
    if (!existing) {
      throw objectiveNotFound(objectiveId);
    }

    let statusChanged = false;
    if (fields.status !== undefined) {
      if (
        !OBJECTIVE_STATUSES.includes(
          fields.status as ObjectiveStatus,
        )
      ) {
        throw invalidInput(
          `Unknown objective status: ${fields.status}`,
        );
      }
      if (fields.status !== existing.status) {
        const allowed =
          OBJECTIVE_TRANSITIONS[
            existing.status as ObjectiveStatus
          ] ?? [];
        if (
          !allowed.includes(fields.status as ObjectiveStatus)
        ) {
          throw invalidObjectiveTransition({
            from: existing.status,
            to: fields.status,
          });
        }
        statusChanged = true;
      }
    }

    if (fields.departmentId !== undefined) {
      await this.assertDepartmentUsable(
        clubId,
        fields.departmentId,
      );
    }

    const updated = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new ObjectiveRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const row = await repo.update(clubId, objectiveId, {
          departmentId: fields.departmentId,
          title: fields.title,
          dueOn: fields.dueOn,
          status: fields.status,
        });
        if (!row) {
          throw objectiveNotFound(objectiveId);
        }

        const meta = domainEventMeta(
          clubId,
          actorId,
          objectiveId,
          correlationId,
        );
        if (statusChanged) {
          await outbox.append(
            createObjectiveEvent(
              "statusChanged",
              {
                objectiveId,
                from: existing.status,
                to: fields.status,
              },
              meta,
            ),
          );
        } else {
          await outbox.append(
            createObjectiveEvent(
              "updated",
              {
                objectiveId,
                changes: Object.keys(fields),
              },
              meta,
            ),
          );
        }
        return row;
      },
    );

    return toObjective(updated);
  }
}

export async function getObjectiveService(): Promise<ObjectiveService> {
  return new ObjectiveService(await getDatabaseClient());
}
