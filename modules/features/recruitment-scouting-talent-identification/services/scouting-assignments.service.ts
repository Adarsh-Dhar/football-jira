import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { hasPermission } from "../../../shared/permissions/index.ts";
import {
  ScoutingAssignmentsRepository,
  toScoutingAssignments,
} from "../repositories/scouting-assignments.repository.ts";
import { ScoutAccountsRepository } from "../repositories/scout-accounts.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  accessDenied,
  invalidInput,
  scoutingAssignmentsNotFound,
  scoutingAssignmentsInvalidTransition,
} from "../errors/index.ts";
import { createScoutingAssignmentsEvent, scoutingAssignmentsEventNames } from "../events/index.ts";
import { Permission } from "../policies/permissions.ts";
import {
  SCOUTING_ASSIGNMENTS_STATUSES,
  SCOUTING_ASSIGNMENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

/**
 * Who is calling. `permissions` are the verified token grants; the
 * service - never the client - decides row visibility from them.
 * When `caller` is omitted the service behaves as an unrestricted
 * internal caller (used by jobs and legacy unit tests).
 */
export interface ScoutingCaller {
  userId?: string | null;
  permissions?: string[];
}

export interface ScoutingAssignmentsListQuery {
  status?: string;
  targetId?: string;
  mine?: boolean;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateScoutingAssignmentsInput {
  title: string;
  scoutId?: string;
  targetId?: string;
  fixtureId?: string;
  dueOn?: string;
  observationNote?: string;
}

export interface UpdateScoutingAssignmentsInput {
  title?: string;
  scoutId?: string;
  targetId?: string;
  fixtureId?: string;
  dueOn?: string;
  observationNote?: string;
  status?: string;
}

function canManageAssignments(caller?: ScoutingCaller): boolean {
  if (!caller) return true;
  return hasPermission(
    caller.permissions ?? [],
    Permission.ScoutingAssignmentsManage,
  );
}

/** staff_id of the caller's linked scout account, or null. */
async function callerStaffId(
  db: SqlClient,
  clubId: string,
  caller?: ScoutingCaller,
): Promise<string | null> {
  if (!caller?.userId) return null;
  const account = await new ScoutAccountsRepository(db).findByUser(
    clubId,
    caller.userId,
  );
  return account?.staff_id ?? null;
}

export class ScoutingAssignmentsService {
  private readonly repo: ScoutingAssignmentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ScoutingAssignmentsRepository(db);
  }

  async list(
    clubId: string,
    query: ScoutingAssignmentsListQuery,
    caller?: ScoutingCaller,
  ) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SCOUTING_ASSIGNMENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown scouting-assignments status: ${query.status}`);
    }

    // Row scoping: callers without the manage permission only ever
    // see assignments booked to their own linked staff record. The
    // `mine` filter applies the same rule for managers who want
    // their personal list.
    let scoutId = query.scoutId as string | undefined;
    const scopedToSelf =
      query.mine === true || !canManageAssignments(caller);
    if (scopedToSelf) {
      const staffId = await callerStaffId(this.db, clubId, caller);
      if (!staffId) {
        return paginatedResult([], 0, page, limit);
      }
      scoutId = staffId;
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      scoutId,
      targetId: query.targetId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toScoutingAssignments), total, page, limit);
  }

  async get(
    clubId: string,
    scouting_assignmentsId: string,
    caller?: ScoutingCaller,
  ) {
    const row = await this.repo.findById(clubId, scouting_assignmentsId);
    if (!row) {
      throw scoutingAssignmentsNotFound(scouting_assignmentsId);
    }
    if (!canManageAssignments(caller)) {
      const staffId = await callerStaffId(this.db, clubId, caller);
      if (!staffId || row.scout_id !== staffId) {
        throw scoutingAssignmentsNotFound(scouting_assignmentsId);
      }
    }
    return toScoutingAssignments(row);
  }

  /**
   * Referenced records must exist inside the same club: the scout
   * is an hr_staff row, the target a recruit_targets row and the
   * fixture a fixt_fixtures row. Prevents assignments pointing at
   * other clubs' or nonexistent records.
   */
  private async assertReferencesExist(input: {
    scoutId?: string;
    targetId?: string;
    fixtureId?: string;
  }, clubId: string) {
    const checks: [string | undefined, string, string][] = [
      [input.scoutId, "hr_staff", "scout"],
      [input.targetId, "recruit_targets", "target"],
      [input.fixtureId, "fixt_fixtures", "fixture"],
    ];
    for (const [id, table, label] of checks) {
      if (!id) continue;
      const result = await this.db.query<{ id: string }>(
        `SELECT * FROM ${table} WHERE club_id = $1 AND id = $2`,
        [clubId, id],
      );
      if (!result.rows[0]) {
        throw invalidInput(`The ${label} does not belong to this club`);
      }
    }
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateScoutingAssignmentsInput,
    correlationId?: string,
  ) {
    await this.assertReferencesExist(input, clubId);

    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutingAssignmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        scoutId: input.scoutId,
        targetId: input.targetId,
        fixtureId: input.fixtureId,
        dueOn: input.dueOn,
        observationNote: input.observationNote,
      });

      await outbox.append(
        createScoutingAssignmentsEvent(
          "created",
          toScoutingAssignments(row),
          domainEventMeta(clubId, actorId, "scouting_assignments", row.id, correlationId),
        ),
      );
      return row;
    });

    return toScoutingAssignments(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    scouting_assignmentsId: string,
    fields: UpdateScoutingAssignmentsInput,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    const existing = await this.repo.findById(clubId, scouting_assignmentsId);
    if (!existing) {
      throw scoutingAssignmentsNotFound(scouting_assignmentsId);
    }

    if (fields.status !== undefined) {
      if (!SCOUTING_ASSIGNMENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown scouting-assignments status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SCOUTING_ASSIGNMENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw scoutingAssignmentsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    if (
      (fields.scoutId !== undefined ||
        fields.targetId !== undefined ||
        fields.fixtureId !== undefined)
    ) {
      await this.assertReferencesExist(
        {
          scoutId: fields.scoutId ?? existing.scout_id ?? undefined,
          targetId: fields.targetId ?? existing.target_id ?? undefined,
          fixtureId: fields.fixtureId ?? existing.fixture_id ?? undefined,
        },
        clubId,
      );
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutingAssignmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, scouting_assignmentsId, {
        title: fields.title,
        scoutId: fields.scoutId,
        targetId: fields.targetId,
        fixtureId: fields.fixtureId,
        dueOn: fields.dueOn,
        observationNote: fields.observationNote,
        status: fields.status,
        completedAt:
          fields.status === "completed" ? new Date().toISOString() : undefined,
      });
      if (!row) {
        throw scoutingAssignmentsNotFound(scouting_assignmentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "scouting_assignments",
        scouting_assignmentsId,
        correlationId,
      );
      const mapped = toScoutingAssignments(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createScoutingAssignmentsEvent(
            fields.status as keyof typeof scoutingAssignmentsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createScoutingAssignmentsEvent(
          "updated",
          { scouting_assignmentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toScoutingAssignments(updated);
  }

  /**
   * The assigned scout (or a manager) moves an assignment from
   * `assigned` to `in_progress`. Ownership is resolved server-side
   * through the caller's scout account link.
   */
  async start(
    clubId: string,
    actorId: string | undefined,
    scouting_assignmentsId: string,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    const existing = await this.repo.findById(clubId, scouting_assignmentsId);
    if (!existing) {
      throw scoutingAssignmentsNotFound(scouting_assignmentsId);
    }

    if (!canManageAssignments(caller)) {
      const staffId = await callerStaffId(this.db, clubId, caller);
      if (!staffId || existing.scout_id !== staffId) {
        throw accessDenied(
          "Only the assigned scout can start this assignment",
        );
      }
    }

    if (
      !isValidTransition(
        SCOUTING_ASSIGNMENTS_STATUS_TRANSITIONS,
        existing.status,
        "in_progress",
      )
    ) {
      throw scoutingAssignmentsInvalidTransition({
        from: existing.status,
        to: "in_progress",
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutingAssignmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, scouting_assignmentsId, {
        status: "in_progress",
      });
      if (!row) {
        throw scoutingAssignmentsNotFound(scouting_assignmentsId);
      }

      await outbox.append(
        createScoutingAssignmentsEvent(
          "in_progress",
          toScoutingAssignments(row),
          domainEventMeta(
            clubId,
            actorId,
            "scouting_assignments",
            scouting_assignmentsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toScoutingAssignments(updated);
  }

  /**
   * complete -> completed. This is the MANAGER OVERRIDE path: the
   * normal completion mechanism is submitting the linked scouting
   * report, which closes the assignment inside the submit
   * transaction (completeInTransaction). The route requires
   * ScoutingAssignmentsApprove, a grant scouts do not hold, and the
   * completion is recorded as a domain event carrying the actor.
   */
  async complete(
    clubId: string,
    actorId: string | undefined,
    scouting_assignmentsId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      scouting_assignmentsId,
      "completed",
      correlationId,
    );
  }

  /**
   * Marks an assignment completed and stamps completed_at. Called
   * by the report-submission flow inside the same transaction so a
   * submitted evaluation always closes its assignment.
   */
  async completeInTransaction(
    tx: SqlClient,
    clubId: string,
    assignmentId: string,
    actorId: string | undefined,
    correlationId?: string,
  ) {
    const repo = new ScoutingAssignmentsRepository(tx);
    const existing = await repo.findById(clubId, assignmentId);
    if (!existing) return null;
    if (
      !isValidTransition(
        SCOUTING_ASSIGNMENTS_STATUS_TRANSITIONS,
        existing.status,
        "completed",
      )
    ) {
      return null;
    }

    const row = await repo.update(clubId, assignmentId, {
      status: "completed",
      completedAt: new Date().toISOString(),
    });
    if (!row) return null;

    const outbox = new EventOutboxWriter(tx);
    await outbox.append(
      createScoutingAssignmentsEvent(
        "completed",
        toScoutingAssignments(row),
        domainEventMeta(
          clubId,
          actorId,
          "scouting_assignments",
          assignmentId,
          correlationId,
        ),
      ),
    );
    return row;
  }

  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    scouting_assignmentsId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, scouting_assignmentsId);
    if (!existing) {
      throw scoutingAssignmentsNotFound(scouting_assignmentsId);
    }
    if (
      !isValidTransition(
        SCOUTING_ASSIGNMENTS_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw scoutingAssignmentsInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutingAssignmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, scouting_assignmentsId, {
        status: targetStatus,
        completedAt:
          targetStatus === "completed" ? new Date().toISOString() : undefined,
      });
      if (!row) {
        throw scoutingAssignmentsNotFound(scouting_assignmentsId);
      }

      await outbox.append(
        createScoutingAssignmentsEvent(
          targetStatus as keyof typeof scoutingAssignmentsEventNames,
          toScoutingAssignments(row),
          domainEventMeta(
            clubId,
            actorId,
            "scouting_assignments",
            scouting_assignmentsId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toScoutingAssignments(updated);
  }

}

export async function getScoutingAssignmentsService(): Promise<ScoutingAssignmentsService> {
  return new ScoutingAssignmentsService(await getDatabaseClient());
}
