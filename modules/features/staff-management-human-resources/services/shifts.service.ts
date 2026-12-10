import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ShiftsRepository,
  toShifts,
} from "../repositories/shifts.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  shiftsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createShiftsEvent, shiftsEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface ShiftsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateShiftsInput {
  staffId: string;
  shiftDate: string;
  startTime?: string;
  endTime?: string;
}

export interface UpdateShiftsInput {
  staffId?: string;
  shiftDate?: string;
  startTime?: string;
  endTime?: string;
}


export class ShiftsService {
  private readonly repo: ShiftsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ShiftsRepository(db);
  }

  async list(clubId: string, query: ShiftsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toShifts), total, page, limit);
  }

  async get(clubId: string, shiftsId: string) {
    const row = await this.repo.findById(clubId, shiftsId);
    if (!row) {
      throw shiftsNotFound(shiftsId);
    }
    return toShifts(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateShiftsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ShiftsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        staffId: input.staffId,
        shiftDate: input.shiftDate,
        startTime: input.startTime,
        endTime: input.endTime,
      });

      await outbox.append(
        createShiftsEvent(
          "created",
          toShifts(row),
          domainEventMeta(clubId, actorId, "shifts", row.id, correlationId),
        ),
      );
      return row;
    });

    return toShifts(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    shiftsId: string,
    fields: UpdateShiftsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, shiftsId);
    if (!existing) {
      throw shiftsNotFound(shiftsId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ShiftsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, shiftsId, {
        staffId: fields.staffId,
        shiftDate: fields.shiftDate,
        startTime: fields.startTime,
        endTime: fields.endTime,
      });
      if (!row) {
        throw shiftsNotFound(shiftsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "shifts",
        shiftsId,
        correlationId,
      );
      const mapped = toShifts(row);



      await outbox.append(
        createShiftsEvent(
          "updated",
          { shiftsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toShifts(updated);
  }

}

export async function getShiftsService(): Promise<ShiftsService> {
  return new ShiftsService(await getDatabaseClient());
}
