import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";
import {
  crossDepartmentRequestNotFound,
  invalidInput,
  invalidRequestTransition,
  requestDepartmentUnavailable,
  sameDepartmentRequest,
} from "../errors/index.ts";
import { createCrossDepartmentRequestEvent } from "../events/index.ts";
import {
  CrossDepartmentRequestRepository,
  toCrossDepartmentRequest,
} from "../repositories/cross-department-request.repository.ts";
import { DepartmentRepository } from "../repositories/department.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { paginationMetadata } from "../utils/index.ts";
import {
  CROSS_DEPARTMENT_REQUEST_STATUSES,
  type CrossDepartmentRequestStatus,
} from "../types/index.ts";

export interface CrossDepartmentRequestListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateCrossDepartmentRequestInput {
  fromDepartmentId: string;
  toDepartmentId: string;
  title: string;
  dueOn?: string;
}

export interface UpdateCrossDepartmentRequestInput {
  fromDepartmentId?: string;
  toDepartmentId?: string;
  title?: string;
  dueOn?: string | null;
  status?: string;
}

const REQUEST_TRANSITIONS: Record<
  CrossDepartmentRequestStatus,
  readonly CrossDepartmentRequestStatus[]
> = {
  open: ["accepted", "declined"],
  accepted: ["completed"],
  completed: [],
  declined: [],
};

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "cross_department_request",
    aggregateId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

export class CrossDepartmentRequestService {
  private readonly requests: CrossDepartmentRequestRepository;
  private readonly departments: DepartmentRepository;

  constructor(private readonly db: SqlClient) {
    this.requests = new CrossDepartmentRequestRepository(db);
    this.departments = new DepartmentRepository(db);
  }

  async list(
    clubId: string,
    query: CrossDepartmentRequestListQuery,
  ) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const { rows, total } = await this.requests.list(clubId, {
      status: query.status,
      page,
      limit: pageSize,
    });

    return {
      data: rows.map(toCrossDepartmentRequest),
      meta: paginationMetadata(total, page, pageSize),
    };
  }

  async get(clubId: string, requestId: string) {
    const row = await this.requests.findById(clubId, requestId);
    if (!row) {
      throw crossDepartmentRequestNotFound(requestId);
    }
    return toCrossDepartmentRequest(row);
  }

  private async assertDepartmentsUsable(
    clubId: string,
    fromDepartmentId: string,
    toDepartmentId: string,
  ): Promise<void> {
    if (fromDepartmentId === toDepartmentId) {
      throw sameDepartmentRequest();
    }

    const [from, to] = await Promise.all([
      this.departments.findById(clubId, fromDepartmentId),
      this.departments.findById(clubId, toDepartmentId),
    ]);
    if (
      !from ||
      !to ||
      from.status !== "active" ||
      to.status !== "active"
    ) {
      throw requestDepartmentUnavailable({
        fromDepartmentId,
        toDepartmentId,
      });
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCrossDepartmentRequestInput,
    correlationId?: string,
  ) {
    await this.assertDepartmentsUsable(
      clubId,
      input.fromDepartmentId,
      input.toDepartmentId,
    );

    const request = await this.requests.create({
      clubId,
      fromDepartmentId: input.fromDepartmentId,
      toDepartmentId: input.toDepartmentId,
      title: input.title,
      dueOn: input.dueOn,
    });

    await new EventOutboxWriter(this.db).append(
      createCrossDepartmentRequestEvent(
        "created",
        toCrossDepartmentRequest(request),
        domainEventMeta(
          clubId,
          actorId,
          request.id,
          correlationId,
        ),
      ),
    );

    return toCrossDepartmentRequest(request);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    requestId: string,
    fields: UpdateCrossDepartmentRequestInput,
    correlationId?: string,
  ) {
    const existing = await this.requests.findById(
      clubId,
      requestId,
    );
    if (!existing) {
      throw crossDepartmentRequestNotFound(requestId);
    }

    let statusChanged = false;
    if (fields.status !== undefined) {
      if (
        !CROSS_DEPARTMENT_REQUEST_STATUSES.includes(
          fields.status as CrossDepartmentRequestStatus,
        )
      ) {
        throw invalidInput(
          `Unknown request status: ${fields.status}`,
        );
      }
      if (fields.status !== existing.status) {
        const allowed =
          REQUEST_TRANSITIONS[
            existing.status as CrossDepartmentRequestStatus
          ] ?? [];
        if (
          !allowed.includes(
            fields.status as CrossDepartmentRequestStatus,
          )
        ) {
          throw invalidRequestTransition({
            from: existing.status,
            to: fields.status,
          });
        }
        statusChanged = true;
      }
    }

    const effectiveFrom =
      fields.fromDepartmentId !== undefined
        ? fields.fromDepartmentId
        : existing.from_department_id;
    const effectiveTo =
      fields.toDepartmentId !== undefined
        ? fields.toDepartmentId
        : existing.to_department_id;

    // Department reassignment is only allowed while the
    // request is still open; once accepted the parties are
    // fixed.
    if (
      effectiveFrom !== existing.from_department_id ||
      effectiveTo !== existing.to_department_id
    ) {
      if (existing.status !== "open") {
        throw invalidRequestTransition({
          reason:
            "Departments can only change while the request is open",
        });
      }
      await this.assertDepartmentsUsable(
        clubId,
        effectiveFrom,
        effectiveTo,
      );
    }

    const updated = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new CrossDepartmentRequestRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const row = await repo.update(clubId, requestId, {
          fromDepartmentId: fields.fromDepartmentId,
          toDepartmentId: fields.toDepartmentId,
          title: fields.title,
          dueOn: fields.dueOn,
          status: fields.status,
        });
        if (!row) {
          throw crossDepartmentRequestNotFound(requestId);
        }

        const meta = domainEventMeta(
          clubId,
          actorId,
          requestId,
          correlationId,
        );
        if (statusChanged) {
          await outbox.append(
            createCrossDepartmentRequestEvent(
              "statusChanged",
              {
                requestId,
                from: existing.status,
                to: fields.status,
              },
              meta,
            ),
          );
        } else {
          await outbox.append(
            createCrossDepartmentRequestEvent(
              "updated",
              {
                requestId,
                changes: Object.keys(fields),
              },
              meta,
            ),
          );
        }
        return row;
      },
    );

    return toCrossDepartmentRequest(updated);
  }
}

export async function getCrossDepartmentRequestService(): Promise<CrossDepartmentRequestService> {
  return new CrossDepartmentRequestService(
    await getDatabaseClient(),
  );
}
