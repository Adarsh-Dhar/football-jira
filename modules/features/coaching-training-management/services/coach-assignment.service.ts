import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CoachAssignmentRepository,
  toCoachAssignment,
} from "../repositories/coach-assignment.repository.ts";
import { SessionRepository } from "../repositories/session.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  coachAssignmentNotFound,
  coachAssignmentInvalidStatus,
  coachAssignmentSessionNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCoachAssignmentEvent } from "../events/index.ts";
import {
  COACH_ASSIGNMENT_STATUSES,
  COACH_ASSIGNMENT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface CoachAssignmentListQuery {
  status?: string;
  sessionId?: string;
  coachId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateCoachAssignmentInput {
  sessionId: string;
  coachId: string;
  role?: string;
}

export interface UpdateCoachAssignmentInput {
  sessionId?: string;
  coachId?: string;
  role?: string | null;
  status?: string;
}

export class CoachAssignmentService {
  private readonly assignments: CoachAssignmentRepository;
  private readonly sessions: SessionRepository;

  constructor(private readonly db: SqlClient) {
    this.assignments = new CoachAssignmentRepository(db);
    this.sessions = new SessionRepository(db);
  }

  async list(clubId: string, query: CoachAssignmentListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !COACH_ASSIGNMENT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown coach assignment status: ${query.status}`);
    }

    const { rows, total } = await this.assignments.list(clubId, {
      status: query.status,
      sessionId: query.sessionId,
      coachId: query.coachId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCoachAssignment), total, page, limit);
  }

  async get(clubId: string, assignmentId: string) {
    const row = await this.assignments.findById(clubId, assignmentId);
    if (!row) {
      throw coachAssignmentNotFound(assignmentId);
    }
    return toCoachAssignment(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCoachAssignmentInput,
    correlationId?: string,
  ) {
    const session = await this.sessions.findById(clubId, input.sessionId);
    if (!session) {
      throw coachAssignmentSessionNotFound(input.sessionId);
    }
    if (session.status === "cancelled") {
      throw invalidInput(
        "Cannot assign a coach to a cancelled session",
        { sessionId: input.sessionId },
      );
    }

    const duplicate = await this.assignments.findBySessionAndCoach(
      clubId,
      input.sessionId,
      input.coachId,
    );
    if (duplicate && duplicate.status !== "declined") {
      throw invalidInput(
        "Coach already has an active assignment for this session",
        { sessionId: input.sessionId, coachId: input.coachId },
      );
    }

    const assignment = await this.assignments.create({
      clubId,
      sessionId: input.sessionId,
      coachId: input.coachId,
      role: input.role,
    });

    await new EventOutboxWriter(this.db).append(
      createCoachAssignmentEvent(
        "assigned",
        toCoachAssignment(assignment),
        domainEventMeta(clubId, actorId, "coach_assignment", assignment.id, correlationId),
      ),
    );

    return toCoachAssignment(assignment);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    assignmentId: string,
    fields: UpdateCoachAssignmentInput,
  ) {
    const existing = await this.assignments.findById(clubId, assignmentId);
    if (!existing) {
      throw coachAssignmentNotFound(assignmentId);
    }

    const targetSessionId = fields.sessionId ?? existing.session_id;
    const targetCoachId = fields.coachId ?? existing.coach_id;
    const reassigned =
      targetSessionId !== existing.session_id ||
      targetCoachId !== existing.coach_id;

    if (reassigned) {
      const session = await this.sessions.findById(clubId, targetSessionId);
      if (!session) {
        throw coachAssignmentSessionNotFound(targetSessionId);
      }
      if (session.status === "cancelled") {
        throw invalidInput(
          "Cannot assign a coach to a cancelled session",
          { sessionId: targetSessionId },
        );
      }

      const duplicate = await this.assignments.findBySessionAndCoach(
        clubId,
        targetSessionId,
        targetCoachId,
      );
      if (duplicate && duplicate.id !== assignmentId && duplicate.status !== "declined") {
        throw invalidInput(
          "Coach already has an active assignment for this session",
          { sessionId: targetSessionId, coachId: targetCoachId },
        );
      }
    }

    if (fields.status !== undefined) {
      if (!COACH_ASSIGNMENT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown coach assignment status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(COACH_ASSIGNMENT_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw coachAssignmentInvalidStatus({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.assignments.update(clubId, assignmentId, {
      sessionId: fields.sessionId,
      coachId: fields.coachId,
      role: fields.role,
      status: fields.status,
    });
    if (!updated) {
      throw coachAssignmentNotFound(assignmentId);
    }

    const meta = domainEventMeta(clubId, actorId, "coach_assignment", assignmentId);
    const outbox = new EventOutboxWriter(this.db);

    if (reassigned) {
      await outbox.append(
        createCoachAssignmentEvent("reassigned", toCoachAssignment(updated), meta),
      );
    } else if (fields.status === "confirmed" && existing.status !== "confirmed") {
      await outbox.append(
        createCoachAssignmentEvent("confirmed", toCoachAssignment(updated), meta),
      );
    } else if (fields.status === "declined" && existing.status !== "declined") {
      await outbox.append(
        createCoachAssignmentEvent("declined", toCoachAssignment(updated), meta),
      );
    } else {
      await outbox.append(
        createCoachAssignmentEvent(
          "updated",
          { assignmentId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toCoachAssignment(updated);
  }
}

export async function getCoachAssignmentService(): Promise<CoachAssignmentService> {
  return new CoachAssignmentService(await getDatabaseClient());
}
