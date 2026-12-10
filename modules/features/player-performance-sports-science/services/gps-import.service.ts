import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  GpsImportRepository,
  toGpsImport,
} from "../repositories/gps-import.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  gpsImportNotFound,
  gpsImportInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createGpsImportEvent } from "../events/index.ts";
import {
  GPS_IMPORT_STATUSES,
  GPS_IMPORT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface GpsImportListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateGpsImportInput {
  source: string;
  sessionRef?: string;
  importedAt?: string;
}

export interface UpdateGpsImportInput {
  source?: string;
  sessionRef?: string;
  importedAt?: string;
  status?: string;
}

export class GpsImportService {
  private readonly imports: GpsImportRepository;

  constructor(private readonly db: SqlClient) {
    this.imports = new GpsImportRepository(db);
  }

  async list(clubId: string, query: GpsImportListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !GPS_IMPORT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown GPS import status: ${query.status}`);
    }

    const { rows, total } = await this.imports.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toGpsImport), total, page, limit);
  }

  async get(clubId: string, gpsImportId: string) {
    const row = await this.imports.findById(clubId, gpsImportId);
    if (!row) {
      throw gpsImportNotFound(gpsImportId);
    }
    return toGpsImport(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateGpsImportInput,
    correlationId?: string,
  ) {
    const gpsImport = await this.imports.create({
      clubId,
      source: input.source,
      sessionRef: input.sessionRef,
      importedAt: input.importedAt,
    });

    await new EventOutboxWriter(this.db).append(
      createGpsImportEvent(
        "created",
        toGpsImport(gpsImport),
        domainEventMeta(clubId, actorId, "gps_import", gpsImport.id, correlationId),
      ),
    );

    return toGpsImport(gpsImport);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    gpsImportId: string,
    fields: UpdateGpsImportInput,
  ) {
    const existing = await this.imports.findById(clubId, gpsImportId);
    if (!existing) {
      throw gpsImportNotFound(gpsImportId);
    }

    // Processed imports are terminal: the upstream sports
    // science system has already consumed the payload.
    if (existing.status === "processed") {
      throw gpsImportInvalidTransition({
        reason: "Processed GPS imports cannot be modified",
      });
    }

    if (fields.status !== undefined) {
      if (!GPS_IMPORT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown GPS import status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(GPS_IMPORT_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw gpsImportInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.imports.update(clubId, gpsImportId, {
      source: fields.source,
      sessionRef: fields.sessionRef,
      importedAt: fields.importedAt,
      status: fields.status,
    });
    if (!updated) {
      throw gpsImportNotFound(gpsImportId);
    }

    const meta = domainEventMeta(clubId, actorId, "gps_import", gpsImportId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "processed" && existing.status !== "processed") {
      await outbox.append(
        createGpsImportEvent("processed", toGpsImport(updated), meta),
      );
    } else if (fields.status === "failed" && existing.status !== "failed") {
      await outbox.append(
        createGpsImportEvent("failed", toGpsImport(updated), meta),
      );
    } else {
      await outbox.append(
        createGpsImportEvent(
          "updated",
          { gpsImportId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toGpsImport(updated);
  }
}

export async function getGpsImportService(): Promise<GpsImportService> {
  return new GpsImportService(await getDatabaseClient());
}
