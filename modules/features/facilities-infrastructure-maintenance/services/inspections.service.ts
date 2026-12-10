import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  InspectionsRepository,
  toInspections,
} from "../repositories/inspections.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  inspectionsNotFound,
  inspectionsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createInspectionsEvent, inspectionsEventNames } from "../events/index.ts";
import {
  INSPECTIONS_STATUSES,
  INSPECTIONS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface InspectionsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateInspectionsInput {
  facilityId: string;
  inspectionType: string;
  inspectedOn?: string;
  result?: string;
}

export interface UpdateInspectionsInput {
  facilityId?: string;
  inspectionType?: string;
  inspectedOn?: string;
  result?: string;
  status?: string;
}


export class InspectionsService {
  private readonly repo: InspectionsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new InspectionsRepository(db);
  }

  async list(clubId: string, query: InspectionsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !INSPECTIONS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown inspections status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toInspections), total, page, limit);
  }

  async get(clubId: string, inspectionsId: string) {
    const row = await this.repo.findById(clubId, inspectionsId);
    if (!row) {
      throw inspectionsNotFound(inspectionsId);
    }
    return toInspections(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateInspectionsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new InspectionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        facilityId: input.facilityId,
        inspectionType: input.inspectionType,
        inspectedOn: input.inspectedOn,
        result: input.result,
      });

      await outbox.append(
        createInspectionsEvent(
          "created",
          toInspections(row),
          domainEventMeta(clubId, actorId, "inspections", row.id, correlationId),
        ),
      );
      return row;
    });

    return toInspections(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    inspectionsId: string,
    fields: UpdateInspectionsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, inspectionsId);
    if (!existing) {
      throw inspectionsNotFound(inspectionsId);
    }

    if (fields.status !== undefined) {
      if (!INSPECTIONS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown inspections status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          INSPECTIONS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw inspectionsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new InspectionsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, inspectionsId, {
        facilityId: fields.facilityId,
        inspectionType: fields.inspectionType,
        inspectedOn: fields.inspectedOn,
        result: fields.result,
        status: fields.status,
      });
      if (!row) {
        throw inspectionsNotFound(inspectionsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "inspections",
        inspectionsId,
        correlationId,
      );
      const mapped = toInspections(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createInspectionsEvent(
            fields.status as keyof typeof inspectionsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createInspectionsEvent(
          "updated",
          { inspectionsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toInspections(updated);
  }

}

export async function getInspectionsService(): Promise<InspectionsService> {
  return new InspectionsService(await getDatabaseClient());
}
