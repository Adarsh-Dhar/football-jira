import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RolesRepository,
  toRoles,
} from "../repositories/roles.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  rolesNotFound,
  rolesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRolesEvent, rolesEventNames } from "../events/index.ts";
import {
  ROLES_STATUSES,
  ROLES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface RolesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateRolesInput {
  title: string;
  unitId?: string;
  responsibilities?: string;
}

export interface UpdateRolesInput {
  title?: string;
  unitId?: string;
  responsibilities?: string;
  status?: string;
}


export class RolesService {
  private readonly repo: RolesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new RolesRepository(db);
  }

  async list(clubId: string, query: RolesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !ROLES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown roles status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRoles), total, page, limit);
  }

  async get(clubId: string, rolesId: string) {
    const row = await this.repo.findById(clubId, rolesId);
    if (!row) {
      throw rolesNotFound(rolesId);
    }
    return toRoles(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRolesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new RolesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        unitId: input.unitId,
        responsibilities: input.responsibilities,
      });

      await outbox.append(
        createRolesEvent(
          "created",
          toRoles(row),
          domainEventMeta(clubId, actorId, "roles", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRoles(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    rolesId: string,
    fields: UpdateRolesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, rolesId);
    if (!existing) {
      throw rolesNotFound(rolesId);
    }

    if (fields.status !== undefined) {
      if (!ROLES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown roles status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          ROLES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw rolesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RolesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, rolesId, {
        title: fields.title,
        unitId: fields.unitId,
        responsibilities: fields.responsibilities,
        status: fields.status,
      });
      if (!row) {
        throw rolesNotFound(rolesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "roles",
        rolesId,
        correlationId,
      );
      const mapped = toRoles(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createRolesEvent(
            fields.status as keyof typeof rolesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createRolesEvent(
          "updated",
          { rolesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRoles(updated);
  }

}

export async function getRolesService(): Promise<RolesService> {
  return new RolesService(await getDatabaseClient());
}
