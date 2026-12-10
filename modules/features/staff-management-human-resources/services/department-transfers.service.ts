import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DepartmentTransfersRepository,
  toDepartmentTransfers,
} from "../repositories/department-transfers.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  departmentTransfersNotFound,
  departmentTransfersInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDepartmentTransfersEvent, departmentTransfersEventNames } from "../events/index.ts";
import {
  DEPARTMENT_TRANSFERS_STATUSES,
  DEPARTMENT_TRANSFERS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DepartmentTransfersListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateDepartmentTransfersInput {
  staffId: string;
  fromDepartmentId?: string;
  toDepartmentId: string;
  effectiveOn?: string;
}

export interface UpdateDepartmentTransfersInput {
  staffId?: string;
  fromDepartmentId?: string;
  toDepartmentId?: string;
  effectiveOn?: string;
  status?: string;
}


export class DepartmentTransfersService {
  private readonly repo: DepartmentTransfersRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new DepartmentTransfersRepository(db);
  }

  async list(clubId: string, query: DepartmentTransfersListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DEPARTMENT_TRANSFERS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown department-transfers status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDepartmentTransfers), total, page, limit);
  }

  async get(clubId: string, department_transfersId: string) {
    const row = await this.repo.findById(clubId, department_transfersId);
    if (!row) {
      throw departmentTransfersNotFound(department_transfersId);
    }
    return toDepartmentTransfers(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDepartmentTransfersInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new DepartmentTransfersRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        staffId: input.staffId,
        fromDepartmentId: input.fromDepartmentId,
        toDepartmentId: input.toDepartmentId,
        effectiveOn: input.effectiveOn,
      });

      await outbox.append(
        createDepartmentTransfersEvent(
          "created",
          toDepartmentTransfers(row),
          domainEventMeta(clubId, actorId, "department_transfers", row.id, correlationId),
        ),
      );
      return row;
    });

    return toDepartmentTransfers(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    department_transfersId: string,
    fields: UpdateDepartmentTransfersInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, department_transfersId);
    if (!existing) {
      throw departmentTransfersNotFound(department_transfersId);
    }

    if (fields.status !== undefined) {
      if (!DEPARTMENT_TRANSFERS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown department-transfers status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          DEPARTMENT_TRANSFERS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw departmentTransfersInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DepartmentTransfersRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, department_transfersId, {
        staffId: fields.staffId,
        fromDepartmentId: fields.fromDepartmentId,
        toDepartmentId: fields.toDepartmentId,
        effectiveOn: fields.effectiveOn,
        status: fields.status,
      });
      if (!row) {
        throw departmentTransfersNotFound(department_transfersId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "department_transfers",
        department_transfersId,
        correlationId,
      );
      const mapped = toDepartmentTransfers(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createDepartmentTransfersEvent(
            fields.status as keyof typeof departmentTransfersEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createDepartmentTransfersEvent(
          "updated",
          { department_transfersId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toDepartmentTransfers(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    department_transfersId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      department_transfersId,
      "approved",
      correlationId,
    );
  }
  /** reject -> rejected */
  async reject(
    clubId: string,
    actorId: string | undefined,
    department_transfersId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      department_transfersId,
      "rejected",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    department_transfersId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, department_transfersId);
    if (!existing) {
      throw departmentTransfersNotFound(department_transfersId);
    }
    if (
      !isValidTransition(
        DEPARTMENT_TRANSFERS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw departmentTransfersInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new DepartmentTransfersRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, department_transfersId, {
        status: targetStatus,
      });
      if (!row) {
        throw departmentTransfersNotFound(department_transfersId);
      }

      await outbox.append(
        createDepartmentTransfersEvent(
          targetStatus as keyof typeof departmentTransfersEventNames,
          toDepartmentTransfers(row),
          domainEventMeta(
            clubId,
            actorId,
            "department_transfers",
            department_transfersId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toDepartmentTransfers(updated);
  }

}

export async function getDepartmentTransfersService(): Promise<DepartmentTransfersService> {
  return new DepartmentTransfersService(await getDatabaseClient());
}
