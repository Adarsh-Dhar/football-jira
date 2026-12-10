import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MaintenanceSchedulesRepository,
  toMaintenanceSchedules,
} from "../repositories/maintenance-schedules.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  maintenanceSchedulesNotFound,
  maintenanceSchedulesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createMaintenanceSchedulesEvent, maintenanceSchedulesEventNames } from "../events/index.ts";
import {
  MAINTENANCE_SCHEDULES_STATUSES,
  MAINTENANCE_SCHEDULES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface MaintenanceSchedulesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateMaintenanceSchedulesInput {
  facilityId: string;
  task: string;
  nextDueOn?: string;
}

export interface UpdateMaintenanceSchedulesInput {
  facilityId?: string;
  task?: string;
  nextDueOn?: string;
  status?: string;
}


export class MaintenanceSchedulesService {
  private readonly repo: MaintenanceSchedulesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new MaintenanceSchedulesRepository(db);
  }

  async list(clubId: string, query: MaintenanceSchedulesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MAINTENANCE_SCHEDULES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown maintenance-schedules status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMaintenanceSchedules), total, page, limit);
  }

  async get(clubId: string, maintenance_schedulesId: string) {
    const row = await this.repo.findById(clubId, maintenance_schedulesId);
    if (!row) {
      throw maintenanceSchedulesNotFound(maintenance_schedulesId);
    }
    return toMaintenanceSchedules(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMaintenanceSchedulesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new MaintenanceSchedulesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        facilityId: input.facilityId,
        task: input.task,
        nextDueOn: input.nextDueOn,
      });

      await outbox.append(
        createMaintenanceSchedulesEvent(
          "created",
          toMaintenanceSchedules(row),
          domainEventMeta(clubId, actorId, "maintenance_schedules", row.id, correlationId),
        ),
      );
      return row;
    });

    return toMaintenanceSchedules(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    maintenance_schedulesId: string,
    fields: UpdateMaintenanceSchedulesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, maintenance_schedulesId);
    if (!existing) {
      throw maintenanceSchedulesNotFound(maintenance_schedulesId);
    }

    if (fields.status !== undefined) {
      if (!MAINTENANCE_SCHEDULES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown maintenance-schedules status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          MAINTENANCE_SCHEDULES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw maintenanceSchedulesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new MaintenanceSchedulesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, maintenance_schedulesId, {
        facilityId: fields.facilityId,
        task: fields.task,
        nextDueOn: fields.nextDueOn,
        status: fields.status,
      });
      if (!row) {
        throw maintenanceSchedulesNotFound(maintenance_schedulesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "maintenance_schedules",
        maintenance_schedulesId,
        correlationId,
      );
      const mapped = toMaintenanceSchedules(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createMaintenanceSchedulesEvent(
            fields.status as keyof typeof maintenanceSchedulesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createMaintenanceSchedulesEvent(
          "updated",
          { maintenance_schedulesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toMaintenanceSchedules(updated);
  }

}

export async function getMaintenanceSchedulesService(): Promise<MaintenanceSchedulesService> {
  return new MaintenanceSchedulesService(await getDatabaseClient());
}
