import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import {
  departmentNotFound,
  invalidInput,
  responsibilityDepartmentArchived,
  responsibilityNotFound,
} from "../errors/index.ts";
import { createResponsibilityEvent } from "../events/index.ts";
import {
  ResponsibilityRepository,
  toResponsibility,
} from "../repositories/responsibility.repository.ts";
import { DepartmentRepository } from "../repositories/department.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { paginationMetadata } from "../utils/index.ts";

export interface ResponsibilityListQuery {
  departmentId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateResponsibilityInput {
  departmentId: string;
  title: string;
  description?: string;
}

export interface UpdateResponsibilityInput {
  departmentId?: string;
  title?: string;
  description?: string;
}

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "responsibility",
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

export class ResponsibilityService {
  private readonly responsibilities: ResponsibilityRepository;
  private readonly departments: DepartmentRepository;

  constructor(private readonly db: SqlClient) {
    this.responsibilities = new ResponsibilityRepository(db);
    this.departments = new DepartmentRepository(db);
  }

  async list(clubId: string, query: ResponsibilityListQuery) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const { rows, total } = await this.responsibilities.list(
      clubId,
      {
        departmentId: query.departmentId,
        search: query.search,
        page,
        limit: pageSize,
      },
    );

    return {
      data: rows.map(toResponsibility),
      meta: paginationMetadata(total, page, pageSize),
    };
  }

  async get(clubId: string, responsibilityId: string) {
    const row = await this.responsibilities.findById(
      clubId,
      responsibilityId,
    );
    if (!row) {
      throw responsibilityNotFound(responsibilityId);
    }
    return toResponsibility(row);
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
      throw responsibilityDepartmentArchived(departmentId);
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateResponsibilityInput,
    correlationId?: string,
  ) {
    await this.assertDepartmentUsable(
      clubId,
      input.departmentId,
    );

    const responsibility = await this.responsibilities.create({
      clubId,
      departmentId: input.departmentId,
      title: input.title,
      description: input.description,
    });

    await new EventOutboxWriter(this.db).append(
      createResponsibilityEvent(
        "created",
        toResponsibility(responsibility),
        domainEventMeta(
          clubId,
          actorId,
          responsibility.id,
          correlationId,
        ),
      ),
    );

    return toResponsibility(responsibility);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    responsibilityId: string,
    fields: UpdateResponsibilityInput,
    correlationId?: string,
  ) {
    const existing = await this.responsibilities.findById(
      clubId,
      responsibilityId,
    );
    if (!existing) {
      throw responsibilityNotFound(responsibilityId);
    }

    if (fields.departmentId !== undefined) {
      await this.assertDepartmentUsable(
        clubId,
        fields.departmentId,
      );
    } else {
      // Editing content of a responsibility owned by an
      // archived department is still allowed; only moves are
      // blocked above.
      const dept = await this.departments.findById(
        clubId,
        existing.department_id,
      );
      if (!dept) {
        throw departmentNotFound(existing.department_id);
      }
    }

    if (
      fields.title === undefined &&
      fields.description === undefined &&
      fields.departmentId === undefined
    ) {
      throw invalidInput("No fields to update");
    }

    const updated = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new ResponsibilityRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const row = await repo.update(
          clubId,
          responsibilityId,
          {
            departmentId: fields.departmentId,
            title: fields.title,
            description: fields.description,
          },
        );
        if (!row) {
          throw responsibilityNotFound(responsibilityId);
        }

        await outbox.append(
          createResponsibilityEvent(
            "updated",
            {
              responsibilityId,
              changes: Object.keys(fields),
            },
            domainEventMeta(
              clubId,
              actorId,
              responsibilityId,
              correlationId,
            ),
          ),
        );
        return row;
      },
    );

    return toResponsibility(updated);
  }
}

export async function getResponsibilityService(): Promise<ResponsibilityService> {
  return new ResponsibilityService(await getDatabaseClient());
}
