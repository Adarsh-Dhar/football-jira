import type { HealthCheckResult } from "../../../academy-youth-development/integrations/common/provider-port.ts";

/**
 * GPS / wearable provider port (SCOUT DESK v27). Real adapters for
 * vendors such as Catapult or STATSports plug in here once the club
 * supplies credentials and API access; until then the registry only
 * contains disabled adapters that report configured:false. CSV
 * export/import remains the functional fallback.
 */

export interface GpsAthlete {
  externalAthleteId: string;
  displayName?: string;
}

export interface GpsSession {
  externalSessionId: string;
  externalAthleteId: string;
  sessionDate: string;
  startedAt?: string;
}

export interface GpsSessionMetric {
  externalAthleteId: string;
  externalSessionId: string;
  sessionDate: string;
  metricKey: string;
  metricValue: number;
  metricUnit?: string;
}

export interface GpsDataProvider {
  readonly provider: string;

  /** List athletes known to the provider. */
  getAthletes(): Promise<GpsAthlete[]>;

  /** List sessions in a date range. */
  getSessions(input: {
    from: string;
    to: string;
  }): Promise<GpsSession[]>;

  /** Pull normalized metrics for one session. */
  getSessionMetrics(input: {
    externalSessionId: string;
    externalAthleteId: string;
  }): Promise<GpsSessionMetric[]>;

  healthCheck(): Promise<HealthCheckResult>;
}

/**
 * Adapter for providers that need credentials or private API
 * access which has not been supplied. Every data method fails
 * loudly instead of pretending synchronization works.
 */
export class DisabledGpsProvider implements GpsDataProvider {
  constructor(readonly provider: string) {}

  private unavailable(): never {
    throw new Error(
      `GPS provider "${this.provider}" is not configured. ` +
        "CSV export/import remains the supported fallback.",
    );
  }

  async getAthletes(): Promise<GpsAthlete[]> {
    this.unavailable();
  }

  async getSessions(): Promise<GpsSession[]> {
    this.unavailable();
  }

  async getSessionMetrics(): Promise<GpsSessionMetric[]> {
    this.unavailable();
  }

  async healthCheck(): Promise<HealthCheckResult> {
    return {
      provider: this.provider,
      configured: false,
      healthy: false,
      message:
        "Provider credentials and API access have not been configured",
      checkedAt: new Date().toISOString(),
    };
  }
}
