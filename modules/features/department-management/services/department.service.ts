import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import {
  departmentArchived,
  departmentHasActiveChildren,
  departmentInvalidStatus,
  departmentNotFound,
  invalidInput,
} from "../errors/index.ts";
import { createDepartmentEvent } from "../events/index.ts";
import {
  DepartmentRepository,
  toDepartment,
} from "../repositories/department.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  normalizeWhitespace,
  paginationMetadata,
} from "../utils/index.ts";
import {
  DEPARTMENT_STATUSES,
  type DepartmentStatus,
} from "../types/index.ts";

export interface DepartmentListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateDepartmentInput {
  name: string;
  code: string;
  headId?: string;
  parentId?: string;
}

export interface UpdateDepartmentInput {
  name?: string;
  code?: string;
  headId?: string | null;
  parentId?: string | null;
  status?: string;
}

const DEPARTMENT_TRANSITIONS: Record<
  DepartmentStatus,
  readonly DepartmentStatus[]
> = {
  active: ["archived"],
  archived: ["active"],
};

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "department",
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function normalizeCode(code: string): string {
  const normalized = normalizeWhitespace(code).toUpperCase();
  if (!normalized) {
    throw invalidInput("Department code is required");
  }
  return normalized;
}

export class DepartmentService {
  private readonly departments: DepartmentRepository;

  constructor(private readonly db: SqlClient) {
    this.departments = new DepartmentRepository(db);
  }

  async list(clubId: string, query: DepartmentListQuery) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const { rows, total } = await this.departments.list(clubId, {
      status: query.status,
      page,
      limit: pageSize,
    });

    return {
      data: rows.map(toDepartment),
      meta: paginationMetadata(total, page, pageSize),
    };
  }

  async get(clubId: string, departmentId: string) {
    const row = await this.departments.findById(clubId, departmentId);
    if (!row) {
      throw departmentNotFound(departmentId);
    }
    return toDepartment(row);
  }

  private async assertParentValid(
    clubId: string,
    departmentId: string | null,
    parentId: string,
  ): Promise<void> {
    if (departmentId && parentId === departmentId) {
      throw invalidInput(
        "A department cannot be its own parent",
      );
    }

    const parent = await this.departments.findById(
      clubId,
      parentId,
    );
    if (!parent) {
      throw departmentNotFound(parentId);
    }
    if (parent.status !== "active") {
      throw departmentArchived(parentId);
    }

    if (departmentId) {
      const cycle = await this.departments.wouldCreateCycle(
        clubId,
        departmentId,
        parentId,
      );
      if (cycle) {
        throw invalidInput(
          "Parent assignment would create a department cycle",
        );
      }
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDepartmentInput,
    correlationId?: string,
  ) {
    const code = normalizeCode(input.code);
    const existing = await this.departments.findByCode(
      clubId,
      code,
    );
    if (existing) {
      throw invalidInput(
        `Department code already exists: ${code}`,
        { code },
      );
    }

    if (input.parentId) {
      await this.assertParentValid(
        clubId,
        null,
        input.parentId,
      );
    }

    const department = await this.departments.create({
      clubId,
      name: normalizeWhitespace(input.name),
      code,
      headId: input.headId,
      parentId: input.parentId,
    });

    await new EventOutboxWriter(this.db).append(
      createDepartmentEvent(
        "created",
        toDepartment(department),
        domainEventMeta(clubId, actorId, department.id, correlationId),
      ),
    );

    return toDepartment(department);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    departmentId: string,
    fields: UpdateDepartmentInput,
    correlationId?: string,
  ) {
    const existing = await this.departments.findById(
      clubId,
      departmentId,
    );
    if (!existing) {
      throw departmentNotFound(departmentId);
    }

    if (fields.status !== undefined) {
      if (
        !DEPARTMENT_STATUSES.includes(
          fields.status as DepartmentStatus,
        )
      ) {
        throw invalidInput(
          `Unknown department status: ${fields.status}`,
        );
      }
      const allowed = DEPARTMENT_TRANSITIONS[
        existing.status as DepartmentStatus
      ] ?? [];
      if (
        fields.status !== existing.status &&
        !allowed.includes(fields.status as DepartmentStatus)
      ) {
        throw departmentInvalidStatus({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const effectiveParentId =
      fields.parentId !== undefined
        ? fields.parentId
        : existing.parent_id;

    if (effectiveParentId !== null) {
      await this.assertParentValid(
        clubId,
        departmentId,
        effectiveParentId,
      );
    }

    // Archiving is blocked while active child departments
    // still exist - archive or re-parent them first.
    if (
      fields.status === "archived" &&
      existing.status !== "archived"
    ) {
      const children =
        await this.departments.countActiveChildren(
          clubId,
          departmentId,
        );
      if (children > 0) {
        throw departmentHasActiveChildren({
          departmentId,
          activeChildren: children,
        });
      }
    }

    const updated = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new DepartmentRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const row = await repo.update(clubId, departmentId, {
          name: fields.name
            ? normalizeWhitespace(fields.name)
            : undefined,
          code:
            fields.code !== undefined
              ? normalizeCode(fields.code)
              : undefined,
          headId: fields.headId,
          parentId: fields.parentId,
          status: fields.status,
        });
        if (!row) {
          throw departmentNotFound(departmentId);
        }

        const meta = domainEventMeta(
          clubId,
          actorId,
          departmentId,
          correlationId,
        );
        if (
          fields.status !== undefined &&
          fields.status !== existing.status
        ) {
          await outbox.append(
            createDepartmentEvent(
              "statusChanged",
              {
                departmentId,
                from: existing.status,
                to: fields.status,
              },
              meta,
            ),
          );
        } else {
          await outbox.append(
            createDepartmentEvent(
              "updated",
              {
                departmentId,
                changes: Object.keys(fields),
              },
              meta,
            ),
          );
        }
        return row;
      },
    );

    return toDepartment(updated);
  }

  /** Guards used by sibling services for membership/objective writes. */
  async assertWritable(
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
      throw departmentArchived(departmentId);
    }
  }
}

export async function getDepartmentService(): Promise<DepartmentService> {
  return new DepartmentService(await getDatabaseClient());
}
