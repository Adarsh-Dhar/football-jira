import {
  getDatabaseClient,
  withTransaction,
} from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  GpsImportRepository,
  toGpsImport,
} from "../repositories/gps-import.repository.ts";
import {
  MetricRepository,
  toAthleteMapping,
  toMetricObservation,
} from "../repositories/metric.repository.ts";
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

// ---------------------------------------------------------------
// GPS metric import pipeline
// ---------------------------------------------------------------

/** One normalized measurement row (validated CSV record). */
export interface MetricRowInput {
  externalAthleteId: string;
  externalSessionId?: string;
  sessionDate: string;
  metricKey: string;
  metricValue: number;
  metricUnit?: string;
  source?: string;
}

export interface ValidateImportInput {
  source: string;
  filename?: string;
  rows: MetricRowInput[];
}

export interface CommitImportInput extends ValidateImportInput {
  mappings?: Record<string, string>;
}

export interface MetricListQuery {
  playerId?: string;
  metricKey?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface ImportRowIssue {
  index: number;
  externalAthleteId?: string;
  reason: string;
}

export interface ImportValidationReport {
  totalRows: number;
  importableRows: number;
  errors: ImportRowIssue[];
  duplicates: ImportRowIssue[];
  unmappedAthletes: string[];
  athletes: {
    externalAthleteId: string;
    playerId: string | null;
    playerName?: string;
  }[];
}

export class GpsImportService {
  private readonly imports: GpsImportRepository;
  private readonly metrics: MetricRepository;

  constructor(private readonly db: SqlClient) {
    this.imports = new GpsImportRepository(db);
    this.metrics = new MetricRepository(db);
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

  /**
   * Validate an import batch without persisting anything: column
   * values were already checked by the zod schema; here we check
   * athlete mapping, club player existence, in-batch duplicates
   * and duplicates against already-imported observations.
   */
  async validateImport(clubId: string, input: ValidateImportInput) {
    const report: ImportValidationReport = {
      totalRows: input.rows.length,
      importableRows: 0,
      errors: [],
      duplicates: [],
      unmappedAthletes: [],
      athletes: [],
    };

    const athleteIds = [...new Set(input.rows.map((r) => r.externalAthleteId))];
    const mappingCache = new Map<string, string | null>();
    const mappings = await this.metrics.listAthleteMappings(clubId);
    for (const m of mappings) {
      mappingCache.set(m.external_athlete_id, m.player_id);
    }

    const seen = new Set<string>();
    const playerCache = new Map<string, boolean>();

    for (let index = 0; index < input.rows.length; index += 1) {
      const row = input.rows[index]!;
      const athleteId = row.externalAthleteId;

      let playerId = mappingCache.get(athleteId) ?? null;
      if (playerId === null || playerId === undefined) {
        if (!report.unmappedAthletes.includes(athleteId)) {
          report.unmappedAthletes.push(athleteId);
        }
        report.errors.push({
          index,
          externalAthleteId: athleteId,
          reason: "No club player mapped to this external athlete id",
        });
        continue;
      }

      if (!playerCache.has(playerId)) {
        playerCache.set(
          playerId,
          await this.metrics.clubPlayerExists(clubId, playerId),
        );
      }
      if (!playerCache.get(playerId)) {
        report.errors.push({
          index,
          externalAthleteId: athleteId,
          reason: "Mapped player is not in this club's squad",
        });
        continue;
      }

      const naturalKey = [
        playerId,
        row.externalSessionId ?? "",
        row.metricKey,
        row.sessionDate,
      ].join("|");
      if (seen.has(naturalKey)) {
        report.duplicates.push({
          index,
          externalAthleteId: athleteId,
          reason: "Duplicate row within this import file",
        });
        continue;
      }
      seen.add(naturalKey);

      const exists = await this.metrics.observationExists({
        clubId,
        playerId,
        metricKey: row.metricKey,
        sessionDate: row.sessionDate,
        externalSessionId: row.externalSessionId,
      });
      if (exists) {
        report.duplicates.push({
          index,
          externalAthleteId: athleteId,
          reason: "Already imported for this player, session and metric",
        });
        continue;
      }

      report.importableRows += 1;
    }

    for (const athleteId of athleteIds) {
      report.athletes.push({
        externalAthleteId: athleteId,
        playerId: mappingCache.get(athleteId) ?? null,
      });
    }

    return report;
  }

  /**
   * Commit a validated import: create the import record, persist
   * any corrected athlete mappings and insert every importable
   * observation - all inside one transaction. Rows that fail
   * validation are recorded on the import and skipped; nothing is
   * partially written outside the transaction.
   */
  async commitImport(
    clubId: string,
    actorId: string | undefined,
    input: CommitImportInput,
    correlationId?: string,
  ) {
    return withTransaction(this.db, async (tx) => {
      const imports = new GpsImportRepository(tx);
      const metrics = new MetricRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      // Persist user-supplied athlete corrections first; each
      // mapped player must belong to this club's squad.
      const mappingErrors: ImportRowIssue[] = [];
      for (const [externalAthleteId, playerId] of Object.entries(
        input.mappings ?? {},
      )) {
        const exists = await metrics.clubPlayerExists(clubId, playerId);
        if (!exists) {
          mappingErrors.push({
            index: -1,
            externalAthleteId,
            reason: `Mapped player ${playerId} is not in this club's squad`,
          });
          continue;
        }
        await metrics.upsertAthleteMapping({
          clubId,
          externalAthleteId,
          playerId,
          source: input.source,
        });
      }

      const gpsImport = await imports.create({
        clubId,
        source: input.source,
        sessionRef: input.filename,
      });

      const report = await this.validateImportRowsWith(
        metrics,
        clubId,
        input.rows,
        input.mappings,
      );

      const observations = [];
      for (const item of report.importable) {
        observations.push({
          clubId,
          importId: gpsImport.id,
          playerId: item.playerId,
          metricKey: item.row.metricKey,
          metricValue: item.row.metricValue,
          metricUnit: item.row.metricUnit,
          sessionDate: item.row.sessionDate,
          externalSessionId: item.row.externalSessionId,
          externalAthleteId: item.row.externalAthleteId,
          source: item.row.source ?? input.source,
        });
      }
      await metrics.createObservations(observations);

      const errors = [...mappingErrors, ...report.errors, ...report.duplicates];
      const updated = await imports.update(clubId, gpsImport.id, {
        rowsTotal: input.rows.length,
        rowsImported: observations.length,
        rowsSkipped: input.rows.length - observations.length,
        importErrors: errors.slice(0, 200),
        status: observations.length > 0 ? "processed" : "failed",
      });

      await outbox.append(
        createGpsImportEvent(
          "processed",
          toGpsImport(updated ?? gpsImport),
          domainEventMeta(
            clubId,
            actorId,
            "gps_import",
            gpsImport.id,
            correlationId,
          ),
        ),
      );

      return {
        import: toGpsImport(updated ?? gpsImport),
        imported: observations.length,
        skipped: input.rows.length - observations.length,
        errors,
      };
    });
  }

  /**
   * Shared row-validation used by both the read-only validate
   * endpoint and the commit transaction. `metrics` may be bound
   * to a transaction client.
   */
  private async validateImportRowsWith(
    metrics: MetricRepository,
    clubId: string,
    rows: MetricRowInput[],
    overrides?: Record<string, string>,
  ): Promise<{
    importable: { row: MetricRowInput; playerId: string }[];
    errors: ImportRowIssue[];
    duplicates: ImportRowIssue[];
  }> {
    const result = {
      importable: [] as { row: MetricRowInput; playerId: string }[],
      errors: [] as ImportRowIssue[],
      duplicates: [] as ImportRowIssue[],
    };

    const mappingCache = new Map<string, string | null>();
    for (const m of await metrics.listAthleteMappings(clubId)) {
      mappingCache.set(m.external_athlete_id, m.player_id);
    }
    for (const [ext, playerId] of Object.entries(overrides ?? {})) {
      mappingCache.set(ext, playerId);
    }

    const seen = new Set<string>();
    const playerCache = new Map<string, boolean>();

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index]!;
      const athleteId = row.externalAthleteId;
      const playerId = mappingCache.get(athleteId) ?? null;

      if (!playerId) {
        result.errors.push({
          index,
          externalAthleteId: athleteId,
          reason: "No club player mapped to this external athlete id",
        });
        continue;
      }
      if (!playerCache.has(playerId)) {
        playerCache.set(
          playerId,
          await metrics.clubPlayerExists(clubId, playerId),
        );
      }
      if (!playerCache.get(playerId)) {
        result.errors.push({
          index,
          externalAthleteId: athleteId,
          reason: "Mapped player is not in this club's squad",
        });
        continue;
      }

      const naturalKey = [
        playerId,
        row.externalSessionId ?? "",
        row.metricKey,
        row.sessionDate,
      ].join("|");
      if (seen.has(naturalKey)) {
        result.duplicates.push({
          index,
          externalAthleteId: athleteId,
          reason: "Duplicate row within this import file",
        });
        continue;
      }
      seen.add(naturalKey);

      const exists = await metrics.observationExists({
        clubId,
        playerId,
        metricKey: row.metricKey,
        sessionDate: row.sessionDate,
        externalSessionId: row.externalSessionId,
      });
      if (exists) {
        result.duplicates.push({
          index,
          externalAthleteId: athleteId,
          reason: "Already imported for this player, session and metric",
        });
        continue;
      }

      result.importable.push({ row, playerId });
    }

    return result;
  }

  async listMetrics(clubId: string, query: MetricListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 100;
    const { rows, total } = await this.metrics.listObservations(clubId, {
      playerId: query.playerId,
      metricKey: query.metricKey,
      from: query.from,
      to: query.to,
      page,
      limit,
    });
    return paginatedResult(rows.map(toMetricObservation), total, page, limit);
  }

  async aggregateMetric(
    clubId: string,
    input: {
      playerId?: string;
      metricKey: string;
      from?: string;
      to?: string;
    },
  ) {
    if (!input.metricKey) {
      throw invalidInput("metricKey is required");
    }
    return this.metrics.aggregateMetric({ clubId, ...input });
  }

  async listAthleteMappings(clubId: string) {
    const rows = await this.metrics.listAthleteMappings(clubId);
    return { data: rows.map(toAthleteMapping) };
  }

  async upsertAthleteMapping(
    clubId: string,
    input: {
      externalAthleteId: string;
      playerId: string;
      source?: string;
    },
  ) {
    const exists = await this.metrics.clubPlayerExists(clubId, input.playerId);
    if (!exists) {
      throw invalidInput(
        "Mapped player is not in this club's squad",
        { playerId: input.playerId },
      );
    }
    const row = await this.metrics.upsertAthleteMapping({
      clubId,
      externalAthleteId: input.externalAthleteId,
      playerId: input.playerId,
      source: input.source,
    });
    return toAthleteMapping(row);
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
