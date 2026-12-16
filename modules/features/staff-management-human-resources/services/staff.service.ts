import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  StaffRepository,
  toStaff,
} from "../repositories/staff.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  staffNotFound,
  staffInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createStaffEvent, staffEventNames } from "../events/index.ts";
import {
  STAFF_STATUSES,
  STAFF_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface StaffListQuery {
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateStaffInput {
  fullName: string;
  jobTitle: string;
  departmentId?: string;
  startOn?: string;
}

export interface UpdateStaffInput {
  fullName?: string;
  jobTitle?: string;
  departmentId?: string;
  startOn?: string;
  status?: string;
}


export class StaffService {
  private readonly repo: StaffRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new StaffRepository(db);
  }

  async list(clubId: string, query: StaffListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !STAFF_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown staff status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toStaff), total, page, limit);
  }

  async get(clubId: string, staffId: string) {
    const row = await this.repo.findById(clubId, staffId);
    if (!row) {
      throw staffNotFound(staffId);
    }
    return toStaff(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateStaffInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new StaffRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        fullName: input.fullName,
        jobTitle: input.jobTitle,
        departmentId: input.departmentId,
        startOn: input.startOn,
      });

      await outbox.append(
        createStaffEvent(
          "created",
          toStaff(row),
          domainEventMeta(clubId, actorId, "staff", row.id, correlationId),
        ),
      );
      return row;
    });

    return toStaff(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    staffId: string,
    fields: UpdateStaffInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, staffId);
    if (!existing) {
      throw staffNotFound(staffId);
    }

    if (fields.status !== undefined) {
      if (!STAFF_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown staff status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          STAFF_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw staffInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new StaffRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, staffId, {
        fullName: fields.fullName,
        jobTitle: fields.jobTitle,
        departmentId: fields.departmentId,
        startOn: fields.startOn,
        status: fields.status,
      });
      if (!row) {
        throw staffNotFound(staffId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "staff",
        staffId,
        correlationId,
      );
      const mapped = toStaff(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createStaffEvent(
            fields.status as keyof typeof staffEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createStaffEvent(
          "updated",
          { staffId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toStaff(updated);
  }

}

export async function getStaffService(): Promise<StaffService> {
  return new StaffService(await getDatabaseClient());
}
