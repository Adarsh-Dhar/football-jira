import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import {
  getGpsProvider,
  listGpsProviders,
} from "../integrations/gps/index.ts";
import type { HealthCheckResult } from "../../academy-youth-development/integrations/common/provider-port.ts";
import { GpsImportService } from "./gps-import.service.ts";
import { invalidInput } from "../errors/index.ts";

/**
 * GPS provider synchronization service (SCOUT DESK v27).
 *
 * Orchestrates provider pulls into the existing validated import
 * pipeline: provider sessions become MetricRowInput rows, athlete
 * mappings resolve external ids to squad players or recruitment
 * targets, and commitImport persists everything transactionally.
 *
 * No vendor is connected by default - every registered adapter is a
 * DisabledGpsProvider until credentials and API access are
 * supplied, and CSV export/import remains the functional fallback.
 */
export class GpsSyncService {
  constructor(private readonly db: SqlClient) {}

  /** Health of every registered provider adapter. */
  async listProviders(): Promise<
    { provider: string; configured: boolean; healthy?: boolean; message?: string }[]
  > {
    const out: HealthCheckResult[] = [];
    for (const name of listGpsProviders()) {
      const adapter = getGpsProvider(name);
      if (!adapter) continue;
      try {
        out.push(await adapter.healthCheck());
      } catch (error) {
        out.push({
          provider: name,
          configured: true,
          healthy: false,
          message: error instanceof Error ? error.message : String(error),
          checkedAt: new Date().toISOString(),
        });
      }
    }
    return out.map((h) => ({
      provider: h.provider,
      configured: h.configured,
      healthy: h.healthy,
      message: h.message,
    }));
  }

  /**
   * Pull sessions + metrics from a configured provider and run them
   * through the standard validate/commit pipeline. Returns an
   * explicit unavailable result when the provider has no
   * credentials - never fabricates a sync.
   */
  async syncProvider(
    clubId: string,
    actorId: string | undefined,
    input: { provider: string; from: string; to: string },
    correlationId?: string,
  ) {
    const adapter = getGpsProvider(input.provider);
    if (!adapter) {
      throw invalidInput(`Unknown GPS provider: ${input.provider}`);
    }
    const health = await adapter.healthCheck();
    if (!health.configured) {
      return {
        provider: input.provider,
        status: "unavailable" as const,
        message: health.message,
        imported: 0,
        skipped: 0,
      };
    }

    const sessions = await adapter.getSessions({
      from: input.from,
      to: input.to,
    });
    const rows = [];
    for (const session of sessions) {
      const metrics = await adapter.getSessionMetrics({
        externalSessionId: session.externalSessionId,
        externalAthleteId: session.externalAthleteId,
      });
      for (const m of metrics) {
        rows.push({
          externalAthleteId: m.externalAthleteId,
          externalSessionId: m.externalSessionId,
          sessionDate: m.sessionDate,
          metricKey: m.metricKey,
          metricValue: m.metricValue,
          ...(m.metricUnit ? { metricUnit: m.metricUnit } : {}),
          source: input.provider,
        });
      }
    }

    const imports = new GpsImportService(this.db);
    const validation = await imports.validateImport(clubId, {
      source: input.provider,
      filename: `sync:${input.provider}:${input.from}:${input.to}`,
      rows,
    });
    if (validation.unmappedAthletes.length > 0) {
      // Do not silently drop athletes: report them so the operator
      // can map them, exactly like a CSV import.
      return {
        provider: input.provider,
        status: "needs_mapping" as const,
        message: `${validation.unmappedAthletes.length} external athlete id(s) are not mapped`,
        unmappedAthletes: validation.unmappedAthletes,
        validation,
        imported: 0,
        skipped: rows.length,
      };
    }

    const result = await imports.commitImport(
      clubId,
      actorId,
      {
        source: input.provider,
        filename: `sync:${input.provider}:${input.from}:${input.to}`,
        rows,
      },
      correlationId,
    );
    return {
      provider: input.provider,
      status: "completed" as const,
      ...result,
    };
  }
}

export async function getGpsSyncService(): Promise<GpsSyncService> {
  return new GpsSyncService(await getDatabaseClient());
}
