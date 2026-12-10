import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ClearanceRequestRepository,
  toClearanceRequest,
} from "../repositories/clearance-request.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  clearanceRequestNotFound,
  clearanceRequestInvalidTransition,
  invalidInput,
} from "../errors/index.ts";
import { createClearanceRequestEvent } from "../events/index.ts";
import {
  CLEARANCE_REQUEST_STATUSES,
  CLEARANCE_REQUEST_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ClearanceRequestListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateClearanceRequestInput {
  subjectId: string;
  requestType: string;
  requestedOn?: string;
}

export interface UpdateClearanceRequestInput {
  subjectId?: string;
  requestType?: string;
  requestedOn?: string;
  status?: string;
}

/**
 * Medical clearance requests for signings / returns. The
 * module coordinates the workflow; clinical findings stay in
 * the secured medical platform.
 */
export class ClearanceRequestService {
  private readonly requests: ClearanceRequestRepository;

  constructor(private readonly db: SqlClient) {
    this.requests = new ClearanceRequestRepository(db);
  }

  async list(clubId: string, query: ClearanceRequestListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !CLEARANCE_REQUEST_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown clearance status: ${query.status}`);
    }

    const { rows, total } = await this.requests.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toClearanceRequest), total, page, limit);
  }

  async get(clubId: string, requestId: string) {
    const row = await this.requests.findById(clubId, requestId);
    if (!row) {
      throw clearanceRequestNotFound(requestId);
    }
    return toClearanceRequest(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateClearanceRequestInput,
    correlationId?: string,
  ) {
    const request = await withTransaction(this.db, async (tx) => {
      const repo = new ClearanceRequestRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        subjectId: input.subjectId,
        requestType: input.requestType,
        requestedOn: input.requestedOn,
      });

      await outbox.append(
        createClearanceRequestEvent(
          "requested",
          toClearanceRequest(row),
          domainEventMeta(
            clubId,
            actorId,
            "clearance_request",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toClearanceRequest(request);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    requestId: string,
    fields: UpdateClearanceRequestInput,
    correlationId?: string,
  ) {
    const existing = await this.requests.findById(clubId, requestId);
    if (!existing) {
      throw clearanceRequestNotFound(requestId);
    }

    // Terminal requests cannot be edited.
    if (existing.status === "completed" || existing.status === "cancelled") {
      throw clearanceRequestInvalidTransition({
        reason: `Clearance request ${requestId} is ${existing.status}`,
      });
    }

    if (fields.status !== undefined && fields.status !== existing.status) {
      if (!CLEARANCE_REQUEST_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown clearance status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          CLEARANCE_REQUEST_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw clearanceRequestInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ClearanceRequestRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, requestId, {
        subjectId: fields.subjectId,
        requestType: fields.requestType,
        requestedOn: fields.requestedOn,
        status: fields.status,
      });
      if (!row) {
        throw clearanceRequestNotFound(requestId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "clearance_request",
        requestId,
        correlationId,
      );
      const mapped = toClearanceRequest(row);

      if (fields.status && fields.status !== existing.status) {
        const key =
          fields.status === "scheduled" ||
          fields.status === "completed" ||
          fields.status === "cancelled"
            ? fields.status
            : "updated";
        await outbox.append(
          createClearanceRequestEvent(key as never, mapped, {
            ...meta,
            causationId: meta.correlationId,
          }),
        );
      } else {
        await outbox.append(
          createClearanceRequestEvent(
            "updated",
            { request: mapped, changes: Object.keys(fields) },
            meta,
          ),
        );
      }

      return row;
    });

    return toClearanceRequest(updated);
  }

  /**
   * Approval workflow (medp.restricted.clearance-requests.approve):
   * approving schedules the assessment; rejecting cancels it.
   * Only 'requested' requests can be decided.
   */
  async approve(
    clubId: string,
    actorId: string | undefined,
    requestId: string,
    correlationId?: string,
  ) {
    const existing = await this.requests.findById(clubId, requestId);
    if (!existing) {
      throw clearanceRequestNotFound(requestId);
    }
    if (existing.status !== "requested") {
      throw clearanceRequestInvalidTransition({
        reason: `Only requested clearance requests can be approved (current: ${existing.status})`,
      });
    }

    const row = await withTransaction(this.db, async (tx) => {
      const repo = new ClearanceRequestRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const updated = await repo.update(clubId, requestId, {
        status: "scheduled",
      });
      if (!updated) {
        throw clearanceRequestNotFound(requestId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "clearance_request",
        requestId,
        correlationId,
      );
      await outbox.append(
        createClearanceRequestEvent(
          "approved",
          toClearanceRequest(updated),
          meta,
        ),
      );
      await outbox.append(
        createClearanceRequestEvent(
          "scheduled",
          toClearanceRequest(updated),
          { ...meta, causationId: meta.correlationId },
        ),
      );
      return updated;
    });

    return toClearanceRequest(row);
  }

  async reject(
    clubId: string,
    actorId: string | undefined,
    requestId: string,
    correlationId?: string,
  ) {
    const existing = await this.requests.findById(clubId, requestId);
    if (!existing) {
      throw clearanceRequestNotFound(requestId);
    }
    if (
      existing.status !== "requested" &&
      existing.status !== "scheduled"
    ) {
      throw clearanceRequestInvalidTransition({
        reason: `Clearance request ${requestId} is ${existing.status}`,
      });
    }

    const row = await withTransaction(this.db, async (tx) => {
      const repo = new ClearanceRequestRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const updated = await repo.update(clubId, requestId, {
        status: "cancelled",
      });
      if (!updated) {
        throw clearanceRequestNotFound(requestId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "clearance_request",
        requestId,
        correlationId,
      );
      await outbox.append(
        createClearanceRequestEvent(
          "rejected",
          toClearanceRequest(updated),
          meta,
        ),
      );
      await outbox.append(
        createClearanceRequestEvent(
          "cancelled",
          toClearanceRequest(updated),
          { ...meta, causationId: meta.correlationId },
        ),
      );
      return updated;
    });

    return toClearanceRequest(row);
  }
}

export async function getClearanceRequestService(): Promise<ClearanceRequestService> {
  return new ClearanceRequestService(await getDatabaseClient());
}
