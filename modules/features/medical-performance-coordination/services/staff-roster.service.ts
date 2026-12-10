import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  StaffRosterRepository,
  toStaffRosterEntry,
} from "../repositories/staff-roster.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { staffRosterNotFound } from "../errors/index.ts";
import { createStaffRosterEvent } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface StaffRosterListQuery {
  staffId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateStaffRosterInput {
  staffId: string;
  shiftDate: string;
  role?: string;
}

export interface UpdateStaffRosterInput {
  staffId?: string;
  shiftDate?: string;
  role?: string;
}

export class StaffRosterService {
  private readonly rosters: StaffRosterRepository;

  constructor(private readonly db: SqlClient) {
    this.rosters = new StaffRosterRepository(db);
  }

  async list(clubId: string, query: StaffRosterListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.rosters.list(clubId, {
      staffId: query.staffId,
      from: query.from,
      to: query.to,
      page,
      limit,
    });

    return paginatedResult(rows.map(toStaffRosterEntry), total, page, limit);
  }

  async get(clubId: string, entryId: string) {
    const row = await this.rosters.findById(clubId, entryId);
    if (!row) {
      throw staffRosterNotFound(entryId);
    }
    return toStaffRosterEntry(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateStaffRosterInput,
    correlationId?: string,
  ) {
    const entry = await withTransaction(this.db, async (tx) => {
      const repo = new StaffRosterRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        staffId: input.staffId,
        shiftDate: input.shiftDate,
        role: input.role,
      });

      await outbox.append(
        createStaffRosterEvent(
          "created",
          toStaffRosterEntry(row),
          domainEventMeta(
            clubId,
            actorId,
            "staff_roster",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toStaffRosterEntry(entry);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    entryId: string,
    fields: UpdateStaffRosterInput,
    correlationId?: string,
  ) {
    const existing = await this.rosters.findById(clubId, entryId);
    if (!existing) {
      throw staffRosterNotFound(entryId);
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new StaffRosterRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, entryId, {
        staffId: fields.staffId,
        shiftDate: fields.shiftDate,
        role: fields.role,
      });
      if (!row) {
        throw staffRosterNotFound(entryId);
      }

      await outbox.append(
        createStaffRosterEvent(
          "updated",
          {
            entry: toStaffRosterEntry(row),
            changes: Object.keys(fields),
          },
          domainEventMeta(
            clubId,
            actorId,
            "staff_roster",
            entryId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toStaffRosterEntry(updated);
  }
}

export async function getStaffRosterService(): Promise<StaffRosterService> {
  return new StaffRosterService(await getDatabaseClient());
}
