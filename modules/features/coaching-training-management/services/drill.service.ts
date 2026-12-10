import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  DrillRepository,
  toDrill,
} from "../repositories/drill.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  drillNotFound,
  drillInvalidStatus,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createDrillEvent } from "../events/index.ts";
import {
  DRILL_STATUSES,
  DRILL_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface DrillListQuery {
  status?: string;
  category?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateDrillInput {
  name: string;
  category?: string;
  description?: string;
}

export interface UpdateDrillInput {
  name?: string;
  category?: string | null;
  description?: string | null;
  status?: string;
}

export class DrillService {
  private readonly drills: DrillRepository;

  constructor(private readonly db: SqlClient) {
    this.drills = new DrillRepository(db);
  }

  async list(clubId: string, query: DrillListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !DRILL_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown drill status: ${query.status}`);
    }

    const { rows, total } = await this.drills.list(clubId, {
      status: query.status,
      category: query.category,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toDrill), total, page, limit);
  }

  async get(clubId: string, drillId: string) {
    const row = await this.drills.findById(clubId, drillId);
    if (!row) {
      throw drillNotFound(drillId);
    }
    return toDrill(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateDrillInput,
    correlationId?: string,
  ) {
    const drill = await this.drills.create({
      clubId,
      name: input.name,
      category: input.category,
      description: input.description,
    });

    await new EventOutboxWriter(this.db).append(
      createDrillEvent(
        "created",
        toDrill(drill),
        domainEventMeta(clubId, actorId, "drill", drill.id, correlationId),
      ),
    );

    return toDrill(drill);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    drillId: string,
    fields: UpdateDrillInput,
  ) {
    const existing = await this.drills.findById(clubId, drillId);
    if (!existing) {
      throw drillNotFound(drillId);
    }

    if (fields.status !== undefined) {
      if (!DRILL_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown drill status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(DRILL_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw drillInvalidStatus({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.drills.update(clubId, drillId, {
      name: fields.name,
      category: fields.category,
      description: fields.description,
      status: fields.status,
    });
    if (!updated) {
      throw drillNotFound(drillId);
    }

    const meta = domainEventMeta(clubId, actorId, "drill", drillId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "retired" && existing.status !== "retired") {
      await outbox.append(
        createDrillEvent("retired", toDrill(updated), meta),
      );
    } else if (fields.status === "active" && existing.status === "retired") {
      await outbox.append(
        createDrillEvent("reactivated", toDrill(updated), meta),
      );
    } else {
      await outbox.append(
        createDrillEvent(
          "updated",
          { drillId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toDrill(updated);
  }
}

export async function getDrillService(): Promise<DrillService> {
  return new DrillService(await getDatabaseClient());
}
