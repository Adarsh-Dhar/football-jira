import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  EquipmentShipmentsRepository,
  toEquipmentShipments,
} from "../repositories/equipment-shipments.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  equipmentShipmentsNotFound,
  equipmentShipmentsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createEquipmentShipmentsEvent, equipmentShipmentsEventNames } from "../events/index.ts";
import {
  EQUIPMENT_SHIPMENTS_STATUSES,
  EQUIPMENT_SHIPMENTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface EquipmentShipmentsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateEquipmentShipmentsInput {
  tripId: string;
  description: string;
}

export interface UpdateEquipmentShipmentsInput {
  tripId?: string;
  description?: string;
  status?: string;
}


export class EquipmentShipmentsService {
  private readonly repo: EquipmentShipmentsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new EquipmentShipmentsRepository(db);
  }

  async list(clubId: string, query: EquipmentShipmentsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !EQUIPMENT_SHIPMENTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown equipment-shipments status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toEquipmentShipments), total, page, limit);
  }

  async get(clubId: string, equipment_shipmentsId: string) {
    const row = await this.repo.findById(clubId, equipment_shipmentsId);
    if (!row) {
      throw equipmentShipmentsNotFound(equipment_shipmentsId);
    }
    return toEquipmentShipments(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateEquipmentShipmentsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new EquipmentShipmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        tripId: input.tripId,
        description: input.description,
      });

      await outbox.append(
        createEquipmentShipmentsEvent(
          "created",
          toEquipmentShipments(row),
          domainEventMeta(clubId, actorId, "equipment_shipments", row.id, correlationId),
        ),
      );
      return row;
    });

    return toEquipmentShipments(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    equipment_shipmentsId: string,
    fields: UpdateEquipmentShipmentsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, equipment_shipmentsId);
    if (!existing) {
      throw equipmentShipmentsNotFound(equipment_shipmentsId);
    }

    if (fields.status !== undefined) {
      if (!EQUIPMENT_SHIPMENTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown equipment-shipments status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          EQUIPMENT_SHIPMENTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw equipmentShipmentsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new EquipmentShipmentsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, equipment_shipmentsId, {
        tripId: fields.tripId,
        description: fields.description,
        status: fields.status,
      });
      if (!row) {
        throw equipmentShipmentsNotFound(equipment_shipmentsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "equipment_shipments",
        equipment_shipmentsId,
        correlationId,
      );
      const mapped = toEquipmentShipments(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createEquipmentShipmentsEvent(
            fields.status as keyof typeof equipmentShipmentsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createEquipmentShipmentsEvent(
          "updated",
          { equipment_shipmentsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toEquipmentShipments(updated);
  }

}

export async function getEquipmentShipmentsService(): Promise<EquipmentShipmentsService> {
  return new EquipmentShipmentsService(await getDatabaseClient());
}
