import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ScoutingAssignmentsRepository,
  toScoutingAssignments,
} from "../repositories/scouting-assignments.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  scoutingAssignmentsNotFound,
  scoutingAssignmentsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createScoutingAssignmentsEvent, scoutingAssignmentsEventNames } from "../events/index.ts";
import {
  SCOUTING_ASSIGNMENTS_STATUSES,
  SCOUTING_ASSIGNMENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ScoutingAssignmentsListQuery {
  status?: string;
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
}

export interface UpdateScoutingAssignmentsInput {
  title?: string;
  scoutId?: string;
  targetId?: string;
  fixtureId?: string;
  dueOn?: string;
  status?: string;
}


export class ScoutingAssignmentsService {
  private readonly repo: ScoutingAssignmentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ScoutingAssignmentsRepository(db);
  }

  async list(clubId: string, query: ScoutingAssignmentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SCOUTING_ASSIGNMENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown scouting-assignments status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toScoutingAssignments), total, page, limit);
  }

  async get(clubId: string, scouting_assignmentsId: string) {
    const row = await this.repo.findById(clubId, scouting_assignmentsId);
    if (!row) {
      throw scoutingAssignmentsNotFound(scouting_assignmentsId);
    }
    return toScoutingAssignments(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateScoutingAssignmentsInput,
    correlationId?: string,
  ) {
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


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutingAssignmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, scouting_assignmentsId, {
        title: fields.title,
        scoutId: fields.scoutId,
        targetId: fields.targetId,
        fixtureId: fields.fixtureId,
        dueOn: fields.dueOn,
        status: fields.status,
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
  /** complete -> completed */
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
