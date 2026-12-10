import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  VehiclesRepository,
  toVehicles,
} from "../repositories/vehicles.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  vehiclesNotFound,
  vehiclesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createVehiclesEvent, vehiclesEventNames } from "../events/index.ts";
import {
  VEHICLES_STATUSES,
  VEHICLES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface VehiclesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateVehiclesInput {
  registration: string;
  vehicleType: string;
  nextServiceOn?: string;
}

export interface UpdateVehiclesInput {
  registration?: string;
  vehicleType?: string;
  nextServiceOn?: string;
  status?: string;
}


export class VehiclesService {
  private readonly repo: VehiclesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new VehiclesRepository(db);
  }

  async list(clubId: string, query: VehiclesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !VEHICLES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown vehicles status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toVehicles), total, page, limit);
  }

  async get(clubId: string, vehiclesId: string) {
    const row = await this.repo.findById(clubId, vehiclesId);
    if (!row) {
      throw vehiclesNotFound(vehiclesId);
    }
    return toVehicles(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateVehiclesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new VehiclesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        registration: input.registration,
        vehicleType: input.vehicleType,
        nextServiceOn: input.nextServiceOn,
      });

      await outbox.append(
        createVehiclesEvent(
          "created",
          toVehicles(row),
          domainEventMeta(clubId, actorId, "vehicles", row.id, correlationId),
        ),
      );
      return row;
    });

    return toVehicles(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    vehiclesId: string,
    fields: UpdateVehiclesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, vehiclesId);
    if (!existing) {
      throw vehiclesNotFound(vehiclesId);
    }

    if (fields.status !== undefined) {
      if (!VEHICLES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown vehicles status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          VEHICLES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw vehiclesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new VehiclesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, vehiclesId, {
        registration: fields.registration,
        vehicleType: fields.vehicleType,
        nextServiceOn: fields.nextServiceOn,
        status: fields.status,
      });
      if (!row) {
        throw vehiclesNotFound(vehiclesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "vehicles",
        vehiclesId,
        correlationId,
      );
      const mapped = toVehicles(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createVehiclesEvent(
            fields.status as keyof typeof vehiclesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createVehiclesEvent(
          "updated",
          { vehiclesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toVehicles(updated);
  }

}

export async function getVehiclesService(): Promise<VehiclesService> {
  return new VehiclesService(await getDatabaseClient());
}
