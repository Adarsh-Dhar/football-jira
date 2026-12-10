import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  OrgChangesRepository,
  toOrgChanges,
} from "../repositories/org-changes.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  orgChangesNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createOrgChangesEvent, orgChangesEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface OrgChangesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateOrgChangesInput {
  changeType: string;
  description?: string;
  effectiveOn?: string;
}

export interface UpdateOrgChangesInput {
  changeType?: string;
  description?: string;
  effectiveOn?: string;
}


export class OrgChangesService {
  private readonly repo: OrgChangesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new OrgChangesRepository(db);
  }

  async list(clubId: string, query: OrgChangesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toOrgChanges), total, page, limit);
  }

  async get(clubId: string, org_changesId: string) {
    const row = await this.repo.findById(clubId, org_changesId);
    if (!row) {
      throw orgChangesNotFound(org_changesId);
    }
    return toOrgChanges(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateOrgChangesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new OrgChangesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        changeType: input.changeType,
        description: input.description,
        effectiveOn: input.effectiveOn,
      });

      await outbox.append(
        createOrgChangesEvent(
          "created",
          toOrgChanges(row),
          domainEventMeta(clubId, actorId, "org_changes", row.id, correlationId),
        ),
      );
      return row;
    });

    return toOrgChanges(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    org_changesId: string,
    fields: UpdateOrgChangesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, org_changesId);
    if (!existing) {
      throw orgChangesNotFound(org_changesId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new OrgChangesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, org_changesId, {
        changeType: fields.changeType,
        description: fields.description,
        effectiveOn: fields.effectiveOn,
      });
      if (!row) {
        throw orgChangesNotFound(org_changesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "org_changes",
        org_changesId,
        correlationId,
      );
      const mapped = toOrgChanges(row);



      await outbox.append(
        createOrgChangesEvent(
          "updated",
          { org_changesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toOrgChanges(updated);
  }

}

export async function getOrgChangesService(): Promise<OrgChangesService> {
  return new OrgChangesService(await getDatabaseClient());
}
