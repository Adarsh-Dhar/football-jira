import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CsvColumnProfileRepository,
  toCsvColumnProfile,
} from "../repositories/csv-profile.repository.ts";
import {
  csvToRecords,
  normalizeHeader,
} from "../utils/csv.utils.ts";
import type { MetricRowInput } from "./gps-import.service.ts";
import {
  csvColumnProfileNotFound,
  invalidInput,
} from "../errors/index.ts";

/**
 * GPS CSV import parsing and column mapping (SCOUT DESK v27).
 *
 * Two file shapes are supported:
 *  - "long": one row per measurement with metricKey/metricValue
 *    columns (the original documented format).
 *  - "wide": one row per athlete/session with one column per
 *    canonical metric; each populated metric cell becomes one
 *    normalized observation.
 *
 * Column names come from per-club mapping profiles so provider
 * exports (Catapult, STATSports, etc.) are never hardcoded.
 */

/** Canonical internal metric keys for wide-format files. */
export const CANONICAL_METRICS = [
  "total_distance",
  "high_speed_running_distance",
  "sprint_distance",
  "max_speed",
  "avg_speed",
  "accelerations",
  "decelerations",
  "player_load",
  "session_duration",
] as const;

/** Canonical fields every import needs regardless of format. */
const REQUIRED_FIELDS = ["externalAthleteId", "sessionDate"] as const;
const LONG_FIELDS = ["metricKey", "metricValue"] as const;

export interface CsvMappingIssue {
  row: number;
  column?: string;
  reason: string;
}

export interface ParsedCsvImport {
  format: "long" | "wide";
  profileId?: string;
  rows: MetricRowInput[];
  issues: CsvMappingIssue[];
  /** Headers present in the file that no mapping consumed. */
  unmappedColumns: string[];
}

export interface ParseCsvInput {
  csv: string;
  source: string;
  filename?: string;
  profileId?: string;
  /** canonical field -> provider column header overrides. */
  columnMapping?: Record<string, string>;
  format?: "long" | "wide";
}

function isLongMapping(mapping: Record<string, string>): boolean {
  return LONG_FIELDS.every((f) => mapping[f]);
}

/** Resolve canonical field -> actual header using normalized names. */
function resolveColumns(
  headers: string[],
  mapping: Record<string, string>,
): { resolved: Map<string, string>; missing: string[] } {
  const byNormalized = new Map<string, string>();
  for (const h of headers) {
    const n = normalizeHeader(h);
    if (!byNormalized.has(n)) byNormalized.set(n, h);
  }
  const resolved = new Map<string, string>();
  const missing: string[] = [];
  for (const [canonical, providerHeader] of Object.entries(mapping)) {
    const direct = headers.find(
      (h) => h === providerHeader || normalizeHeader(h) === normalizeHeader(providerHeader),
    );
    const header = direct ?? byNormalized.get(normalizeHeader(providerHeader));
    if (header) {
      resolved.set(canonical, header);
    } else {
      missing.push(providerHeader);
    }
  }
  return { resolved, missing };
}

function toNumber(value: string): number | undefined {
  const cleaned = value.replace(/[,\s]/g, "");
  if (cleaned === "") return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

/** "1,234.5 m" -> { value: 1234.5, unit: "m" } when a unit suffix exists. */
function splitUnit(value: string): { value: string; unit?: string } {
  const match = value.trim().match(/^(.*?)(?:\s+)([a-zA-Z%/][a-zA-Z0-9%/]*)$/);
  if (match && toNumber(match[1]!) !== undefined) {
    return { value: match[1]!.trim(), unit: match[2] };
  }
  return { value: value.trim() };
}

export class GpsCsvService {
  private readonly profiles: CsvColumnProfileRepository;

  constructor(private readonly db: SqlClient) {
    this.profiles = new CsvColumnProfileRepository(db);
  }

  // ---------------------------------------------------- profiles --

  async listProfiles(clubId: string, source?: string) {
    const rows = await this.profiles.list(clubId, source);
    return { data: rows.map(toCsvColumnProfile) };
  }

  async createProfile(
    clubId: string,
    actorId: string | undefined,
    input: {
      name: string;
      source: string;
      format: "long" | "wide";
      columnMapping: Record<string, string>;
      isActive?: boolean;
    },
  ) {
    const row = await this.profiles.create({
      clubId,
      name: input.name,
      source: input.source,
      format: input.format,
      columnMapping: input.columnMapping,
      isActive: input.isActive,
      createdBy: actorId,
    });
    return toCsvColumnProfile(row);
  }

  async updateProfile(
    clubId: string,
    profileId: string,
    fields: {
      name?: string;
      format?: "long" | "wide";
      columnMapping?: Record<string, string>;
      isActive?: boolean;
    },
  ) {
    const row = await this.profiles.update(clubId, profileId, fields);
    if (!row) throw csvColumnProfileNotFound(profileId);
    return toCsvColumnProfile(row);
  }

  // ------------------------------------------------------ parse --

  async parse(clubId: string, input: ParseCsvInput): Promise<ParsedCsvImport> {
    let profileMapping: Record<string, string> = {};
    let profileFormat: "long" | "wide" | undefined;
    let profileId: string | undefined;

    if (input.profileId) {
      const profile = await this.profiles.findById(clubId, input.profileId);
      if (!profile) throw csvColumnProfileNotFound(input.profileId);
      profileMapping = profile.column_mapping ?? {};
      profileFormat = profile.format === "wide" ? "wide" : "long";
      profileId = profile.id;
    }

    const mapping = { ...profileMapping, ...(input.columnMapping ?? {}) };
    const { headers, records } = csvToRecords(input.csv);
    if (headers.length === 0) {
      throw invalidInput("The CSV file is empty or has no header row");
    }

    // Auto-detect format when neither profile nor caller specified.
    const format =
      input.format ??
      profileFormat ??
      (mapping.metricKey && mapping.metricValue ? "long" : undefined) ??
      (isLongMapping(mapping) ? "long" : detectFormat(headers, records));

    if (format === "long") {
      return this.parseLong(headers, records, mapping, {
        source: input.source,
        profileId,
      });
    }
    return this.parseWide(headers, records, mapping, {
      source: input.source,
      profileId,
    });
  }

  private parseLong(
    headers: string[],
    records: Record<string, string>[],
    mapping: Record<string, string>,
    ctx: { source: string; profileId?: string },
  ): ParsedCsvImport {
    const effective = { ...defaultLongMapping(headers), ...mapping };
    // Optional columns that fail to resolve are ignored rather than
    // aborting the import; required fields are checked below.
    const { resolved } = resolveColumns(headers, effective);
    const issues: CsvMappingIssue[] = [];

    const col = (canonical: string) => resolved.get(canonical);
    const requiredMissing = REQUIRED_FIELDS.filter((f) => !col(f));
    for (const f of [...requiredMissing, ...LONG_FIELDS.filter((f) => !col(f))]) {
      issues.push({
        row: 0,
        reason: `Required column for "${f}" is not mapped`,
      });
    }
    if (issues.length > 0) {
      return {
        format: "long",
        profileId: ctx.profileId,
        rows: [],
        issues,
        unmappedColumns: unmapped(headers, resolved),
      };
    }

    const rows: MetricRowInput[] = [];
    records.forEach((record, idx) => {
      const line = idx + 2; // header is line 1
      const get = (canonical: string) => {
        const header = col(canonical);
        return header ? record[header] ?? "" : "";
      };
      const externalAthleteId = get("externalAthleteId");
      const sessionDate = get("sessionDate");
      const metricKey = get("metricKey");
      const metricValueRaw = get("metricValue");
      const { value: metricValueText, unit: inlineUnit } = splitUnit(metricValueRaw);
      const metricValue = toNumber(metricValueText);
      const metricUnit = get("metricUnit") || inlineUnit;

      if (!externalAthleteId) {
        issues.push({ row: line, reason: "Missing externalAthleteId" });
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}/.test(sessionDate)) {
        issues.push({
          row: line,
          column: col("sessionDate"),
          reason: "sessionDate must be YYYY-MM-DD",
        });
        return;
      }
      if (!metricKey) {
        issues.push({ row: line, reason: "Missing metricKey" });
        return;
      }
      if (metricValue === undefined) {
        issues.push({
          row: line,
          column: col("metricValue"),
          reason: "metricValue must be a number",
        });
        return;
      }
      rows.push({
        externalAthleteId,
        ...(get("externalSessionId")
          ? { externalSessionId: get("externalSessionId") }
          : {}),
        sessionDate: sessionDate.slice(0, 10),
        metricKey,
        metricValue,
        ...(metricUnit ? { metricUnit } : {}),
        ...(get("source") ? { source: get("source") } : { source: ctx.source }),
      });
    });

    return {
      format: "long",
      profileId: ctx.profileId,
      rows,
      issues,
      unmappedColumns: unmapped(headers, resolved),
    };
  }

  private parseWide(
    headers: string[],
    records: Record<string, string>[],
    mapping: Record<string, string>,
    ctx: { source: string; profileId?: string },
  ): ParsedCsvImport {
    const effective: Record<string, string> = {
      externalAthleteId: "externalAthleteId",
      externalSessionId: "externalSessionId",
      sessionDate: "sessionDate",
      ...mapping,
    };
    const { resolved } = resolveColumns(headers, effective);
    const issues: CsvMappingIssue[] = [];

    const col = (canonical: string) => resolved.get(canonical);
    for (const f of REQUIRED_FIELDS) {
      if (!col(f)) {
        issues.push({ row: 0, reason: `Required column for "${f}" is not mapped` });
      }
    }

    // Metric columns: explicit canonical mappings plus any header
    // that normalizes to a canonical metric key.
    const metricColumns = new Map<string, { header: string; unitHeader?: string }>();
    for (const metric of CANONICAL_METRICS) {
      const explicit = mapping[metric];
      const header =
        (explicit && headers.find(
          (h) => h === explicit || normalizeHeader(h) === normalizeHeader(explicit),
        )) ||
        headers.find((h) => normalizeHeader(h) === metric);
      if (header) {
        const unitHeader = headers.find(
          (h) =>
            normalizeHeader(h) === `${normalizeHeader(header)}_unit` ||
            normalizeHeader(h) === `unit_${normalizeHeader(header)}`,
        );
        metricColumns.set(metric, { header, unitHeader });
      }
    }

    if (metricColumns.size === 0) {
      issues.push({
        row: 0,
        reason:
          "No canonical metric columns found. Map at least one of: " +
          CANONICAL_METRICS.join(", "),
      });
    }
    if (issues.length > 0) {
      return {
        format: "wide",
        profileId: ctx.profileId,
        rows: [],
        issues,
        unmappedColumns: unmapped(headers, resolved),
      };
    }

    const rows: MetricRowInput[] = [];
    records.forEach((record, idx) => {
      const line = idx + 2;
      const get = (canonical: string) => {
        const header = col(canonical);
        return header ? record[header] ?? "" : "";
      };
      const externalAthleteId = get("externalAthleteId");
      const sessionDate = get("sessionDate");
      if (!externalAthleteId) {
        issues.push({ row: line, reason: "Missing externalAthleteId" });
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}/.test(sessionDate)) {
        issues.push({
          row: line,
          column: col("sessionDate"),
          reason: "sessionDate must be YYYY-MM-DD",
        });
        return;
      }
      const base = {
        externalAthleteId,
        ...(get("externalSessionId")
          ? { externalSessionId: get("externalSessionId") }
          : {}),
        sessionDate: sessionDate.slice(0, 10),
        source: get("source") || ctx.source,
      };
      for (const [metricKey, { header, unitHeader }] of metricColumns) {
        const raw = record[header] ?? "";
        if (raw.trim() === "") continue; // optional metric absent
        const { value, unit: inlineUnit } = splitUnit(raw);
        const metricValue = toNumber(value);
        const metricUnit =
          (unitHeader ? record[unitHeader] : "") || inlineUnit;
        if (metricValue === undefined) {
          issues.push({
            row: line,
            column: header,
            reason: `"${metricKey}" value must be a number`,
          });
          continue;
        }
        rows.push({
          ...base,
          metricKey,
          metricValue,
          ...(metricUnit ? { metricUnit } : {}),
        });
      }
    });

    return {
      format: "wide",
      profileId: ctx.profileId,
      rows,
      issues,
      unmappedColumns: unmapped(headers, resolved),
    };
  }
}

/** Long format is assumed when the classic metricKey/metricValue
 * headers (or their mapped equivalents) are present. */
function detectFormat(
  headers: string[],
  records: Record<string, string>[],
): "long" | "wide" {
  const normalized = new Set(headers.map(normalizeHeader));
  if (
    normalized.has("metrickey") ||
    normalized.has("metric_key") ||
    normalized.has("metric")
  ) {
    return "long";
  }
  // Heuristic: wide files have many numeric metric columns.
  if (records.length > 0) {
    const first = records[0]!;
    const numericCols = Object.values(first).filter(
      (v) => v !== "" && Number.isFinite(Number(v.replace(/[,\s]/g, ""))),
    ).length;
    if (numericCols >= 3) return "wide";
  }
  return "long";
}

/** Canonical long-format defaults matched by normalized header name. */
function defaultLongMapping(headers: string[]): Record<string, string> {
  const wanted: Record<string, string[]> = {
    externalAthleteId: ["externalathleteid", "athleteid", "athlete_id", "playerid", "player_id", "external_id"],
    externalSessionId: ["externalsessionid", "sessionid", "session_id", "session_ref"],
    sessionDate: ["sessiondate", "date", "session_date"],
    metricKey: ["metrickey", "metric_key", "metric", "parameter"],
    metricValue: ["metricvalue", "metric_value", "value", "total"],
    metricUnit: ["metricunit", "metric_unit", "unit", "units"],
    source: ["source", "provider"],
  };
  const normalized = headers.map(normalizeHeader);
  const mapping: Record<string, string> = {};
  for (const [canonical, candidates] of Object.entries(wanted)) {
    const idx = normalized.findIndex((h) => candidates.includes(h));
    if (idx >= 0) mapping[canonical] = headers[idx]!;
  }
  return mapping;
}

function unmapped(
  headers: string[],
  resolved: Map<string, string>,
): string[] {
  const used = new Set(resolved.values());
  return headers.filter((h) => !used.has(h));
}

export async function getGpsCsvService(): Promise<GpsCsvService> {
  const { getDatabaseClient } = await import(
    "../../academy-youth-development/database/index.ts"
  );
  return new GpsCsvService(await getDatabaseClient());
}
