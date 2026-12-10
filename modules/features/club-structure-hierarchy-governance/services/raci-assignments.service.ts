import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RaciAssignmentsRepository,
  toRaciAssignments,
} from "../repositories/raci-assignments.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  raciAssignmentsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRaciAssignmentsEvent, raciAssignmentsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface RaciAssignmentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRaciAssignmentsInput {
  subject: string;
  roleId: string;
  raciType: string;
}

export interface UpdateRaciAssignmentsInput {
  subject?: string;
  roleId?: string;
  raciType?: string;
}


export class RaciAssignmentsService {
  private readonly repo: RaciAssignmentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RaciAssignmentsRepository(db);
  }

  async list(clubId: string, query: RaciAssignmentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toRaciAssignments), total, page, limit);
  }

  async get(clubId: string, raci_assignmentsId: string) {
    const row = await this.repo.findById(clubId, raci_assignmentsId);
    if (!row) {
      throw raciAssignmentsNotFound(raci_assignmentsId);
    }
    return toRaciAssignments(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRaciAssignmentsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RaciAssignmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        subject: input.subject,
        roleId: input.roleId,
        raciType: input.raciType,
      });

      await outbox.append(
        createRaciAssignmentsEvent(
          "created",
          toRaciAssignments(row),
          domainEventMeta(clubId, actorId, "raci_assignments", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRaciAssignments(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    raci_assignmentsId: string,
    fields: UpdateRaciAssignmentsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, raci_assignmentsId);
    if (!existing) {
      throw raciAssignmentsNotFound(raci_assignmentsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RaciAssignmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, raci_assignmentsId, {
        subject: fields.subject,
        roleId: fields.roleId,
        raciType: fields.raciType,
      });
      if (!row) {
        throw raciAssignmentsNotFound(raci_assignmentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "raci_assignments",
        raci_assignmentsId,
        correlationId,
      );
      const mapped = toRaciAssignments(row);



      await outbox.append(
        createRaciAssignmentsEvent(
          "updated",
          { raci_assignmentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRaciAssignments(updated);
  }

}

export async function getRaciAssignmentsService(): Promise<RaciAssignmentsService> {
  return new RaciAssignmentsService(await getDatabaseClient());
}
