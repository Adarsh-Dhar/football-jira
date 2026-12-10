import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  HospitalityPackagesRepository,
  toHospitalityPackages,
} from "../repositories/hospitality-packages.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  hospitalityPackagesNotFound,
  hospitalityPackagesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createHospitalityPackagesEvent, hospitalityPackagesEventNames } from "../events/index.ts";
import {
  HOSPITALITY_PACKAGES_STATUSES,
  HOSPITALITY_PACKAGES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface HospitalityPackagesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateHospitalityPackagesInput {
  name: string;
  description?: string;
  capacity?: number;
  price?: number;
}

export interface UpdateHospitalityPackagesInput {
  name?: string;
  description?: string;
  capacity?: number;
  price?: number;
  status?: string;
}


export class HospitalityPackagesService {
  private readonly repo: HospitalityPackagesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new HospitalityPackagesRepository(db);
  }

  async list(clubId: string, query: HospitalityPackagesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !HOSPITALITY_PACKAGES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown hospitality-packages status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toHospitalityPackages), total, page, limit);
  }

  async get(clubId: string, hospitality_packagesId: string) {
    const row = await this.repo.findById(clubId, hospitality_packagesId);
    if (!row) {
      throw hospitalityPackagesNotFound(hospitality_packagesId);
    }
    return toHospitalityPackages(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateHospitalityPackagesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new HospitalityPackagesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        name: input.name,
        description: input.description,
        capacity: input.capacity,
        price: input.price,
      });

      await outbox.append(
        createHospitalityPackagesEvent(
          "created",
          toHospitalityPackages(row),
          domainEventMeta(clubId, actorId, "hospitality_packages", row.id, correlationId),
        ),
      );
      return row;
    });

    return toHospitalityPackages(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    hospitality_packagesId: string,
    fields: UpdateHospitalityPackagesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, hospitality_packagesId);
    if (!existing) {
      throw hospitalityPackagesNotFound(hospitality_packagesId);
    }

    if (fields.status !== undefined) {
      if (!HOSPITALITY_PACKAGES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown hospitality-packages status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          HOSPITALITY_PACKAGES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw hospitalityPackagesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new HospitalityPackagesRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, hospitality_packagesId, {
        name: fields.name,
        description: fields.description,
        capacity: fields.capacity,
        price: fields.price,
        status: fields.status,
      });
      if (!row) {
        throw hospitalityPackagesNotFound(hospitality_packagesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "hospitality_packages",
        hospitality_packagesId,
        correlationId,
      );
      const mapped = toHospitalityPackages(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createHospitalityPackagesEvent(
            fields.status as keyof typeof hospitalityPackagesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createHospitalityPackagesEvent(
          "updated",
          { hospitality_packagesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toHospitalityPackages(updated);
  }

}

export async function getHospitalityPackagesService(): Promise<HospitalityPackagesService> {
  return new HospitalityPackagesService(await getDatabaseClient());
}
