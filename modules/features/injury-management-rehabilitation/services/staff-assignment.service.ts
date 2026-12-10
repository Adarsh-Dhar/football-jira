import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  StaffAssignmentRepository,
  toStaffAssignment,
  InjuryRepository,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  invalidInput,
  staffAssignmentInjuryNotFound,
  staffAssignmentInvalidTransition,
  staffAssignmentNotFound
} from "../errors/index.ts";
import { createStaffAssignmentEvent } from "../events/index.ts";
import {
  STAFF_ASSIGNMENT_STATUSES,
  STAFF_ASSIGNMENT_STATUS_TRANSITIONS,
  domainEventMeta,
    paginatedResult,
} from "../utils/index.ts";

export interface StaffAssignmentListQuery {
  status?: string;
  injuryId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateStaffAssignmentInput {
  injuryId: string;
  staffId: string;
  responsibility?: string | null;
}

export interface UpdateStaffAssignmentInput {
  injuryId?: string | null;
  staffId?: string | null;
  responsibility?: string | null;
  status?: string | null;
}

export class StaffAssignmentService {
  private readonly staffAssignments: StaffAssignmentRepository;
  private readonly injuries: InjuryRepository;
  constructor(private readonly db: SqlClient) {
    this.staffAssignments = new StaffAssignmentRepository(db);
    this.injuries = new InjuryRepository(db);
  }

  async list(clubId: string, query: StaffAssignmentListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !STAFF_ASSIGNMENT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown staffAssignment status: ${query.status}`);
    }
    const { rows, total } = await this.staffAssignments.list(clubId, {
      status: query.status, injuryId: query.injuryId, page, limit,
    });

    return paginatedResult(rows.map(toStaffAssignment), total, page, limit);
  }

  async get(clubId: string, staffAssignmentId: string) {
    const row = await this.staffAssignments.findById(clubId, staffAssignmentId);
    if (!row) {
      throw staffAssignmentNotFound(staffAssignmentId);
    }
    return toStaffAssignment(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateStaffAssignmentInput,
    correlationId?: string,
  ) {
    const injury = await this.injuries.findById(clubId, input.injuryId);
    if (!injury) {
      throw staffAssignmentInjuryNotFound(input.injuryId);
    }
    const staffAssignment = await this.staffAssignments.create({
      clubId,
      injuryId: input.injuryId,
      staffId: input.staffId,
      responsibility: input.responsibility
    });

    await new EventOutboxWriter(this.db).append(
      createStaffAssignmentEvent(
        "created",
        toStaffAssignment(staffAssignment),
        domainEventMeta(clubId, actorId, "staffAssignment", staffAssignment.id, correlationId),
      ),
    );
    return toStaffAssignment(staffAssignment);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    staffAssignmentId: string,
    fields: UpdateStaffAssignmentInput,
  ) {
    const existing = await this.staffAssignments.findById(clubId, staffAssignmentId);
    if (!existing) {
      throw staffAssignmentNotFound(staffAssignmentId);
    }

    const currentTransitions = STAFF_ASSIGNMENT_STATUS_TRANSITIONS[existing.status];
    if ((!currentTransitions || currentTransitions.length === 0) &&
        Object.values(fields).some((v) => v !== undefined)) {
      throw staffAssignmentInvalidTransition({ reason: "Record is in a terminal state" });
    }
    if (fields.status !== undefined && fields.status !== null) {
      if (!STAFF_ASSIGNMENT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown staffAssignment status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        const allowed = STAFF_ASSIGNMENT_STATUS_TRANSITIONS[existing.status];
        if (!allowed || !allowed.includes(fields.status as never)) {
          throw staffAssignmentInvalidTransition({ from: existing.status, to: fields.status });
        }
      }
    } else if (Object.keys(fields).length === 0 ||
        (fields.status === undefined && false)) {
      // no-op handled below
    }
    const updated = await this.staffAssignments.update(clubId, staffAssignmentId, {
      injuryId: fields.injuryId,
      staffId: fields.staffId,
      responsibility: fields.responsibility,
      status: fields.status
    });
    if (!updated) {
      throw staffAssignmentNotFound(staffAssignmentId);
    }

    const meta = domainEventMeta(clubId, actorId, "staffAssignment", staffAssignmentId);
    const outbox = new EventOutboxWriter(this.db);
    if (fields.status === "ended" && existing.status !== "ended") {
      await outbox.append(
        createStaffAssignmentEvent("ended", toStaffAssignment(updated), meta),
      );
      return toStaffAssignment(updated);
    }
    await outbox.append(
      createStaffAssignmentEvent(
        "updated",
        { staffAssignmentId, changes: Object.keys(fields) },
        meta,
      ),
    );

    return toStaffAssignment(updated);
  }

}

export async function getStaffAssignmentService(): Promise<StaffAssignmentService> {
  return new StaffAssignmentService(await getDatabaseClient());
}
