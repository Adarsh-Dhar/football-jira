import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  LeaveRequestsRepository,
  toLeaveRequests,
} from "../repositories/leave-requests.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  leaveRequestsNotFound,
  leaveRequestsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createLeaveRequestsEvent, leaveRequestsEventNames } from "../events/index.ts";
import {
  LEAVE_REQUESTS_STATUSES,
  LEAVE_REQUESTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface LeaveRequestsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateLeaveRequestsInput {
  staffId: string;
  startsOn: string;
  endsOn: string;
}

export interface UpdateLeaveRequestsInput {
  staffId?: string;
  startsOn?: string;
  endsOn?: string;
  status?: string;
}


export class LeaveRequestsService {
  private readonly repo: LeaveRequestsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new LeaveRequestsRepository(db);
  }

  async list(clubId: string, query: LeaveRequestsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !LEAVE_REQUESTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown leave-requests status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toLeaveRequests), total, page, limit);
  }

  async get(clubId: string, leave_requestsId: string) {
    const row = await this.repo.findById(clubId, leave_requestsId);
    if (!row) {
      throw leaveRequestsNotFound(leave_requestsId);
    }
    return toLeaveRequests(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateLeaveRequestsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new LeaveRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        staffId: input.staffId,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
      });

      await outbox.append(
        createLeaveRequestsEvent(
          "created",
          toLeaveRequests(row),
          domainEventMeta(clubId, actorId, "leave_requests", row.id, correlationId),
        ),
      );
      return row;
    });

    return toLeaveRequests(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    leave_requestsId: string,
    fields: UpdateLeaveRequestsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, leave_requestsId);
    if (!existing) {
      throw leaveRequestsNotFound(leave_requestsId);
    }

    if (fields.status !== undefined) {
      if (!LEAVE_REQUESTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown leave-requests status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          LEAVE_REQUESTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw leaveRequestsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new LeaveRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, leave_requestsId, {
        staffId: fields.staffId,
        startsOn: fields.startsOn,
        endsOn: fields.endsOn,
        status: fields.status,
      });
      if (!row) {
        throw leaveRequestsNotFound(leave_requestsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "leave_requests",
        leave_requestsId,
        correlationId,
      );
      const mapped = toLeaveRequests(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createLeaveRequestsEvent(
            fields.status as keyof typeof leaveRequestsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createLeaveRequestsEvent(
          "updated",
          { leave_requestsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toLeaveRequests(updated);
  }
  /** approve -> approved */
  async approve(
    clubId: string,
    actorId: string | undefined,
    leave_requestsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      leave_requestsId,
      "approved",
      correlationId,
    );
  }
  /** reject -> rejected */
  async reject(
    clubId: string,
    actorId: string | undefined,
    leave_requestsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      leave_requestsId,
      "rejected",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    leave_requestsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, leave_requestsId);
    if (!existing) {
      throw leaveRequestsNotFound(leave_requestsId);
    }
    if (
      !isValidTransition(
        LEAVE_REQUESTS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw leaveRequestsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new LeaveRequestsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, leave_requestsId, {
        status: targetStatus,
      });
      if (!row) {
        throw leaveRequestsNotFound(leave_requestsId);
      }

      await outbox.append(
        createLeaveRequestsEvent(
          targetStatus as keyof typeof leaveRequestsEventNames,
          toLeaveRequests(row),
          domainEventMeta(
            clubId,
            actorId,
            "leave_requests",
            leave_requestsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toLeaveRequests(updated);
  }

}

export async function getLeaveRequestsService(): Promise<LeaveRequestsService> {
  return new LeaveRequestsService(await getDatabaseClient());
}
