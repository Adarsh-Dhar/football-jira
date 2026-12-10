import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RoleAssignmentsRepository,
  toRoleAssignments,
} from "../repositories/role-assignments.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  roleAssignmentsNotFound,
  roleAssignmentsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRoleAssignmentsEvent, roleAssignmentsEventNames } from "../events/index.ts";
import {
  ROLE_ASSIGNMENTS_STATUSES,
  ROLE_ASSIGNMENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RoleAssignmentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRoleAssignmentsInput {
  roleId: string;
  personId: string;
  startsOn?: string;
  endsOn?: string;
}

export interface UpdateRoleAssignmentsInput {
  roleId?: string;
  personId?: string;
  startsOn?: string;
  endsOn?: string;
  status?: string;
}


export class RoleAssignmentsService {
  private readonly repo: RoleAssignmentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RoleAssignmentsRepository(db);
  }

  async list(clubId: string, query: RoleAssignmentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ROLE_ASSIGNMENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown role-assignments status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRoleAssignments), total, page, limit);
  }

  async get(clubId: string, role_assignmentsId: string) {
    const row = await this.repo.findById(clubId, role_assignmentsId);
    if (!row) {
      throw roleAssignmentsNotFound(role_assignmentsId);
    }
    return toRoleAssignments(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRoleAssignmentsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RoleAssignmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        roleId: input.roleId,
        personId: input.personId,
        startsOn: input.startsOn,
        endsOn: input.endsOn,
      });

      await outbox.append(
        createRoleAssignmentsEvent(
          "created",
          toRoleAssignments(row),
          domainEventMeta(clubId, actorId, "role_assignments", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRoleAssignments(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    role_assignmentsId: string,
    fields: UpdateRoleAssignmentsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, role_assignmentsId);
    if (!existing) {
      throw roleAssignmentsNotFound(role_assignmentsId);
    }

    if (fields.status !== undefined) {
      if (!ROLE_ASSIGNMENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown role-assignments status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ROLE_ASSIGNMENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw roleAssignmentsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RoleAssignmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, role_assignmentsId, {
        roleId: fields.roleId,
        personId: fields.personId,
        startsOn: fields.startsOn,
        endsOn: fields.endsOn,
        status: fields.status,
      });
      if (!row) {
        throw roleAssignmentsNotFound(role_assignmentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "role_assignments",
        role_assignmentsId,
        correlationId,
      );
      const mapped = toRoleAssignments(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createRoleAssignmentsEvent(
            fields.status as keyof typeof roleAssignmentsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createRoleAssignmentsEvent(
          "updated",
          { role_assignmentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRoleAssignments(updated);
  }

}

export async function getRoleAssignmentsService(): Promise<RoleAssignmentsService> {
  return new RoleAssignmentsService(await getDatabaseClient());
}
